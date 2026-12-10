import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { getQuestion, QUESTIONS } from './content';
import { createSession, isGroup, MAX_PLAYERS, MIN_PLAYERS, reduce } from './engine/engine';
import { createKataSession, pickWords } from './engine/kata';
import { pickQuestions } from './engine/pack';
import type { GameEvent, GameKind, PackConfig, Session } from './engine/types';
import { newId, storage } from './storage';

/**
 * Mode Dua HP lewat Supabase Realtime (broadcast + presence, tanpa tabel).
 *
 * Host menjadi sumber kebenaran: HP lain mengirim aksi (`intent`) ke host,
 * host menjalankan reducer lalu menyiarkan snapshot sesi (`state`) dengan nomor `rev`.
 * Tiap aksi bernomor urut; host mencatat nomor terakhir yang sudah diproses per pemain (`acks`)
 * dan menyiarkannya. Aksi yang belum tercatat dikirim ulang tiap 2 detik, dan diterapkan ulang
 * di atas snapshot yang diterima supaya layar tidak sesaat mundur.
 * Host = pemain hadir yang paling awal bergabung; kalau host keluar, pemain berikutnya
 * melanjutkan dari snapshot terakhir yang ia punya.
 */

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const REALTIME_READY = Boolean(URL && KEY);

/** Tanpa O/0/I/1 supaya mudah dibacakan. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newRoomCode = () =>
  'DC-' + Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
export const normalizeCode = (raw: string) => {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^DC/, '');
  return c.length === 4 && [...c].every((ch) => ALPHABET.includes(ch)) ? `DC-${c}` : null;
};

export type Member = { id: string; name: string; joinedAt: string };
/** `acks`: nomor urut aksi terakhir tiap pemain yang sudah diproses host. */
type Snapshot = { rev: number; session: Session | null; acks?: Record<string, number> };
type Pending = { seq: number; e: GameEvent };
type IntentBatch = { playerId: string; events: Pending[] };
type Status = 'idle' | 'connecting' | 'online' | 'offline' | 'full' | 'error';

export const room = $state<{
  code: string | null;
  me: Member | null;
  status: Status;
  members: Member[];
  session: Session | null;
  rev: number;
}>({ code: null, me: null, status: 'idle', members: [], session: null, rev: 0 });

let client: SupabaseClient | null = null;
let channel: RealtimeChannel | null = null;
/** Aksi HP ini yang belum dikonfirmasi host, urut nomor. */
let pending: Pending[] = [];
let lastSeq = 0;
/** Dipegang host (dan ikut di snapshot, supaya host pengganti mewarisinya). */
let acks: Record<string, number> = {};
let timer: ReturnType<typeof setInterval> | null = null;
let connectTimeout: ReturnType<typeof setTimeout> | null = null;

const meKey = (code: string) => `dc:room:${code}`;

/** Host: pemain hadir paling awal. Setelah sesi mulai, hanya pemain sesi yang bisa jadi host. */
export function hostId(): string | null {
  const eligible = room.session
    ? room.members.filter((m) => room.session!.players.some((p) => p.id === m.id))
    : room.members;
  return eligible[0]?.id ?? null;
}
export const isHost = () => !!room.me && hostId() === room.me.id;

export function joinRoom(code: string, name: string) {
  leaveRoom();
  // Identitas per ruang tetap sama saat muat ulang, supaya bisa melanjutkan sesi.
  let me: Member | null = null;
  try {
    me = JSON.parse(localStorage.getItem(meKey(code)) ?? 'null');
  } catch {
    /* abaikan */
  }
  if (!me || me.name !== name) me = { id: me?.id ?? newId(), name, joinedAt: me?.joinedAt ?? new Date().toISOString() };
  localStorage.setItem(meKey(code), JSON.stringify(me));
  storage.setMe({ id: me.id, name });

  Object.assign(room, { code, me, status: 'connecting', members: [], session: storage.loadActive(code), rev: 0 });
  if (!REALTIME_READY) {
    room.status = 'error';
    return;
  }
  client ??= createClient(URL!, KEY!);
  channel = client.channel(`room:${code}`, { config: { broadcast: { self: false }, presence: { key: me.id } } });

  channel
    .on('presence', { event: 'sync' }, onPresence)
    .on('broadcast', { event: 'state' }, ({ payload }) => onState(payload as Snapshot))
    .on('broadcast', { event: 'intent' }, ({ payload }) => isHost() && applyBatch(payload as IntentBatch))
    .on('broadcast', { event: 'hello' }, () => isHost() && broadcastState())
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(connectTimeout!);
        room.status = 'online';
        await channel?.track({ ...room.me });
        channel?.send({ type: 'broadcast', event: 'hello', payload: {} });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        room.status = room.status === 'online' || room.session ? 'offline' : 'error';
      } else if (status === 'CLOSED' && channel) {
        room.status = 'offline';
      }
    });

  connectTimeout = setTimeout(() => {
    if (room.status === 'connecting') room.status = 'error';
  }, 12000);
  timer = setInterval(tick, 2000);
}

export function leaveRoom() {
  if (timer) clearInterval(timer);
  if (connectTimeout) clearTimeout(connectTimeout);
  timer = connectTimeout = null;
  const ch = channel;
  channel = null;
  if (ch) void client?.removeChannel(ch);
  pending = [];
  acks = {};
  Object.assign(room, { code: null, me: null, status: 'idle', members: [], session: null, rev: 0 });
}

function onPresence() {
  if (!channel) return;
  const byId = new Map<string, Member>();
  for (const metas of Object.values(channel.presenceState<Member>())) {
    for (const m of metas) if (m.id && !byId.has(m.id)) byId.set(m.id, { id: m.id, name: m.name, joinedAt: m.joinedAt });
  }
  room.members = [...byId.values()].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.id.localeCompare(b.id));

  // Ruang penuh: yang datang terakhir (di luar 8 pertama) mundur, selama sesi belum mulai.
  if (!room.session && room.me) {
    const i = room.members.findIndex((m) => m.id === room.me!.id);
    if (i >= MAX_PLAYERS) {
      const ch = channel;
      channel = null;
      void client?.removeChannel(ch);
      room.status = 'full';
      return;
    }
  }
  // Setiap HP yang punya snapshot ikut menyiarkan saat ada yang datang/pergi:
  // penerima mengambil rev tertinggi, jadi host yang baru kembali tidak memakai sesi basi.
  if (isHost() || room.rev > 0) broadcastState();
}

function onState(snap: Snapshot) {
  if (!snap) return;
  // Sesi baru (mis. "main lagi") selalu diterima; selain itu hanya rev yang lebih baru.
  const newer = snap.rev > room.rev || (snap.session && room.session && snap.session.id !== room.session.id);
  if (!newer) return;
  if (!snap.session && room.session && room.session.phase !== 'done') return; // abaikan host baru yang belum punya sesi
  room.rev = snap.rev;
  if (snap.acks) acks = snap.acks;
  // Host kembali ke lobi: yang masih melihat ringkasan tetap di ringkasan sampai memilih sendiri.
  if (!snap.session && room.session?.phase === 'done') return;
  if (!snap.session) return setSession(null);
  // Snapshot host bisa belum memuat aksi kita yang masih di jalan: terapkan ulang di atasnya,
  // supaya layar tidak sesaat mundur (mis. formulir jawaban muncul lagi setelah dikunci).
  const done = acks[room.me?.id ?? ''] ?? 0;
  pending = pending.filter((p) => p.seq > done);
  setSession(pending.reduce((acc, p) => reduce(acc, p.e, getQuestion), snap.session));
}

function setSession(s: Session | null) {
  const before = room.session;
  room.session = s;
  if (!s || !room.code) return;
  storage.saveActive(s, room.code);
  if (s.phase === 'done' && before?.phase !== 'done') {
    storage.markSeen(s.questionIds.filter((_, i) => s.rounds[i].match));
  }
}

function broadcastState() {
  channel?.send({
    type: 'broadcast',
    event: 'state',
    payload: { rev: room.rev, session: $state.snapshot(room.session), acks: { ...acks } },
  });
}

/** Host: jalankan reducer. Mengembalikan true bila sesi berubah. */
function apply(e: GameEvent): boolean {
  if (!room.session) return false;
  const next = reduce($state.snapshot(room.session) as Session, e, getQuestion);
  if (JSON.stringify(next) === JSON.stringify(room.session)) return false;
  room.rev++;
  setSession(next);
  return true;
}

/** Host: terapkan aksi seorang pemain sesuai urutan, masing-masing tepat sekali. */
function applyBatch(batch: IntentBatch) {
  if (!batch?.playerId || !Array.isArray(batch.events)) return;
  for (const { seq, e } of [...batch.events].sort((a, b) => a.seq - b.seq)) {
    if (seq <= (acks[batch.playerId] ?? 0)) continue;
    apply(e);
    acks[batch.playerId] = seq;
  }
  room.rev++; // acks berubah atau pengirim ketinggalan: selalu siarkan snapshot terbaru
  broadcastState();
}

function sendPending() {
  if (!room.me || !pending.length) return;
  channel?.send({ type: 'broadcast', event: 'intent', payload: { playerId: room.me.id, events: pending } satisfies IntentBatch });
}

/** Kirim aksi pemain ini: host langsung menerapkan, yang lain lewat host. */
export function send(e: GameEvent) {
  if (!room.session) return;
  if (isHost()) {
    if (apply(e)) broadcastState();
    return;
  }
  // Tampilkan langsung di HP sendiri supaya terasa cepat; host tetap yang memutuskan.
  setSession(reduce($state.snapshot(room.session) as Session, e, getQuestion));
  lastSeq = Math.max(Date.now(), lastSeq + 1); // naik terus, juga setelah muat ulang
  pending.push({ seq: lastSeq, e });
  sendPending();
}

function tick() {
  if (!channel || room.status !== 'online') return;
  if (isHost()) {
    // Baru jadi host (migrasi) dengan aksi sendiri yang belum terkirim: terapkan sendiri.
    if (pending.length && room.me) applyBatch({ playerId: room.me.id, events: pending.splice(0) });
    // Host baru melanjutkan sesi; detak supaya HP yang tersambung ulang ikut.
    broadcastState();
    return;
  }
  sendPending();
}

/** Host memulai sesi dengan semua yang ada di lobi. */
export function startRoomSession(config: PackConfig, kind: GameKind = 'cerita') {
  if (!isHost() || !room.code) return;
  const members = room.members.slice(0, MAX_PLAYERS);
  if (members.length < MIN_PLAYERS) return;
  if (kind === 'kata') {
    // Kata Kita khusus berdua.
    if (members.length !== 2 || !config.kata) return;
    room.rev++;
    setSession(
      createKataSession({
        id: newId(),
        mode: 'realtime',
        roomCode: room.code,
        players: members.map((m) => ({ id: m.id, name: m.name })),
        words: pickWords(config.kata.category, config.count, storage.seen()),
        kata: config.kata,
        at: new Date().toISOString(),
      }),
    );
    broadcastState();
    return;
  }
  const questionIds = pickQuestions(QUESTIONS, config, storage.seen(), Math.random, {
    group: isGroup(members.length),
    guess: kind === 'tebak',
  });
  room.rev++;
  setSession(
    createSession({
      id: newId(),
      mode: 'realtime',
      game: kind,
      roomCode: room.code,
      players: members.map((m) => ({ id: m.id, name: m.name })),
      config: { ...config, count: questionIds.length },
      questionIds,
      at: new Date().toISOString(),
    }),
  );
  broadcastState();
}

/** Kembali ke lobi untuk main lagi di ruang yang sama (host). */
export function backToLobby() {
  if (room.code) storage.clearActive(room.code);
  if (isHost()) {
    room.rev++;
    room.session = null;
    broadcastState();
  } else {
    room.session = null;
  }
}

/** Keluar dari ruang sepenuhnya dan lupakan sesi aktifnya. */
export function forgetRoom() {
  if (room.code) {
    storage.clearActive(room.code);
    localStorage.removeItem(meKey(room.code));
  }
  leaveRoom();
}
