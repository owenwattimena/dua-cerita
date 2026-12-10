import type {
  Answer, GameEvent, GameKind, Guess, Match, PackConfig, Player, Question, QuestionLookup, Round, Session,
} from './types';
import { acceptsAnswer, giveUp, newTurn, resolveKata } from './kata';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const isGroup = (playerCount: number) => playerCount >= 3;

/**
 * Membandingkan jawaban semua pemain. Tidak pernah menghasilkan skor, hanya kategori netral.
 * - Jawaban yang dilewati tidak ikut dibandingkan; kurang dari 2 jawaban = "skipped".
 *   (Untuk 2 pemain ini berarti: satu melewati = "skipped", sama seperti sebelumnya.)
 * - Ada teks bebas = "open" (ditampilkan berdampingan).
 * - Opsi: semua sama = "same"; grup dengan mayoritas (> separuh) sama = "close"; lainnya "different".
 * - Skala: rentang 0 = "same", rentang 1 = "close", lebih = "different".
 */
export function compare(q: Question, answers: Answer[]): Match {
  void q;
  const given = answers.filter((a) => a.kind !== 'skipped');
  if (given.length < 2) return 'skipped';
  if (given.some((a) => a.kind === 'text')) return 'open';

  if (given.every((a) => a.kind === 'option')) {
    const counts = new Map<number, number>();
    for (const a of given) counts.set(a.index, (counts.get(a.index) ?? 0) + 1);
    const top = Math.max(...counts.values());
    if (top === given.length) return 'same';
    if (given.length >= 3 && top > given.length / 2) return 'close';
    return 'different';
  }
  if (given.every((a) => a.kind === 'scale')) {
    const values = given.map((a) => a.value);
    const range = Math.max(...values) - Math.min(...values);
    return range === 0 ? 'same' : range === 1 ? 'close' : 'different';
  }
  // Kombinasi tak terduga (mis. data rusak): tampilkan berdampingan saja.
  return 'open';
}

/** Tebak Aku: seberapa dekat tebakan dengan jawaban tokoh. Teks bebas tokoh = selalu "miss" (lain dari dugaan). */
export function judgeGuess(q: Question, target: Answer | undefined, guess: Answer | undefined): Guess {
  void q;
  if (!target || !guess || target.kind === 'skipped' || guess.kind === 'skipped') return 'none';
  if (target.kind === 'option' && guess.kind === 'option') return target.index === guess.index ? 'exact' : 'miss';
  if (target.kind === 'scale' && guess.kind === 'scale') {
    const d = Math.abs(target.value - guess.value);
    return d === 0 ? 'exact' : d === 1 ? 'near' : 'miss';
  }
  return 'miss';
}

/** Pertanyaan yang bisa ditebak: semua kecuali teks bebas. */
export const isGuessable = (q: Question) => q.type !== 'open';

export function emptyRound(): Round {
  return { answers: {}, starredBy: [], nextBy: [] };
}

export function createSession(init: {
  id: string;
  mode: Session['mode'];
  game?: GameKind;
  roomCode?: string;
  players: Player[];
  config: PackConfig;
  questionIds: string[];
  at: string;
}): Session {
  const tebak = init.game === 'tebak';
  return {
    id: init.id,
    mode: init.mode,
    ...(tebak ? { game: 'tebak' as const } : {}),
    roomCode: init.roomCode,
    players: init.players,
    config: init.config,
    questionIds: init.questionIds,
    // Tebak Aku: tokoh bergilir urut pemain.
    rounds: init.questionIds.map((_, i) =>
      tebak ? { ...emptyRound(), target: init.players[i % init.players.length].id } : emptyRound(),
    ),
    qIndex: 0,
    phase: init.questionIds.length ? 'answering' : 'done',
    startedAt: init.at,
  };
}

const isPlayer = (s: Session, id: string) => s.players.some((p) => p.id === id);
const addOnce = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

function withRound(s: Session, i: number, round: Round): Session {
  const rounds = s.rounds.slice();
  rounds[i] = round;
  return { ...s, rounds };
}

/**
 * Reducer murni. Idempoten: event yang sama diterima dua kali tidak mengubah hasil,
 * dan event untuk pertanyaan yang sudah lewat diabaikan (penting untuk realtime).
 */
export function reduce(s: Session, e: GameEvent, lookup: QuestionLookup): Session {
  if (s.phase === 'done') return s;

  switch (e.type) {
    case 'lock': {
      if (s.phase !== 'answering' || e.qIndex !== s.qIndex || !isPlayer(s, e.playerId)) return s;
      const round = s.rounds[s.qIndex];
      if (round.answers[e.playerId]) return s;
      if (round.kata && !acceptsAnswer(s, e.answer)) return s;
      const answers = { ...round.answers, [e.playerId]: e.answer };
      if (s.players.every((p) => answers[p.id])) {
        return { ...withRound(s, s.qIndex, resolve(s, { ...round, answers }, lookup)), phase: 'reveal' };
      }
      return withRound(s, s.qIndex, { ...round, answers });
    }

    case 'unlock': {
      if (s.phase !== 'answering' || e.qIndex !== s.qIndex) return s;
      const round = s.rounds[s.qIndex];
      if (round.kata) return s; // Kata Kita: kunci = final
      if (!round.answers[e.playerId]) return s;
      const answers = { ...round.answers };
      delete answers[e.playerId];
      return withRound(s, s.qIndex, { ...round, answers });
    }

    case 'star': {
      const round = s.rounds[e.qIndex];
      if (!round?.match || !isPlayer(s, e.playerId)) return s;
      const starredBy = e.starred
        ? addOnce(round.starredBy, e.playerId)
        : round.starredBy.filter((id) => id !== e.playerId);
      return withRound(s, e.qIndex, { ...round, starredBy });
    }

    case 'next': {
      if (s.phase !== 'reveal' || e.qIndex !== s.qIndex || !isPlayer(s, e.playerId)) return s;
      const round = s.rounds[s.qIndex];
      const nextBy = addOnce(round.nextBy, e.playerId);
      const moved = withRound(s, s.qIndex, { ...round, nextBy });
      if (nextBy.length < s.players.length) return moved;
      // Kata Kita: kata belum ditutup → putaran baru di kata yang sama.
      if (round.kata && round.match === undefined) {
        return { ...withRound(s, s.qIndex, newTurn(round)), phase: 'answering' };
      }
      const last = s.qIndex >= s.questionIds.length - 1;
      return last
        ? { ...moved, phase: 'done', endedAt: e.at }
        : { ...moved, qIndex: s.qIndex + 1, phase: 'answering' };
    }

    case 'end':
      return { ...s, phase: 'done', endedAt: e.at };

    case 'giveup': {
      const round = s.rounds[s.qIndex];
      if (!round.kata || round.match !== undefined || e.qIndex !== s.qIndex || !isPlayer(s, e.playerId)) return s;
      const giveUpBy = addOnce(round.kata.giveUpBy, e.playerId);
      const marked = { ...round, kata: { ...round.kata, giveUpBy } };
      if (giveUpBy.length < s.players.length) return withRound(s, s.qIndex, marked);
      return { ...withRound(s, s.qIndex, giveUp(marked)), phase: 'reveal' };
    }

    case 'remove': {
      if (!isPlayer(s, e.playerId)) return s;
      const players = s.players.filter((p) => p.id !== e.playerId);
      if (players.length < MIN_PLAYERS) return { ...s, players, phase: 'done', endedAt: e.at };
      if (s.game === 'tebak') return settle(retarget(s, players, e.playerId, e.at), lookup, e.at);
      return settle({ ...s, players }, lookup, e.at);
    }
  }
}

/**
 * Setelah daftar pemain berubah: kalau semua yang tersisa sudah mengunci, ungkap;
 * kalau semua sudah menekan Lanjut, maju.
 */
function settle(s: Session, lookup: QuestionLookup, at: string): Session {
  const round = s.rounds[s.qIndex];
  if (s.phase === 'answering' && s.players.every((p) => round.answers[p.id])) {
    return { ...withRound(s, s.qIndex, resolve(s, round, lookup)), phase: 'reveal' };
  }
  if (s.phase === 'reveal' && s.players.every((p) => round.nextBy.includes(p.id))) {
    const last = s.qIndex >= s.questionIds.length - 1;
    return last ? { ...s, phase: 'done', endedAt: at } : { ...s, qIndex: s.qIndex + 1, phase: 'answering' };
  }
  return s;
}

/** Hitung hasil ronde saat semua sudah mengunci. */
function resolve(s: Session, round: Round, lookup: QuestionLookup): Round {
  if (round.kata) return resolveKata(s, round);
  const q = lookup(s.questionIds[s.qIndex]);
  if (s.game !== 'tebak' || !round.target) {
    const match = q ? compare(q, s.players.map((p) => round.answers[p.id])) : 'open';
    return { ...round, match };
  }
  const target = round.answers[round.target];
  const guesses: Record<string, Guess> = {};
  for (const p of s.players) {
    if (p.id !== round.target) guesses[p.id] = q ? judgeGuess(q, target, round.answers[p.id]) : 'none';
  }
  return { ...round, guesses, match: guessMatch(target, Object.values(guesses)) };
}

/** Tebak Aku memakai Match yang sama supaya ringkasan, riwayat, dan gambar tetap jalan. */
function guessMatch(target: Answer | undefined, guesses: Guess[]): Match {
  if (!target || target.kind === 'skipped') return 'skipped';
  const judged = guesses.filter((g) => g !== 'none');
  if (!judged.length) return 'skipped';
  if (judged.every((g) => g === 'exact')) return 'same';
  if (judged.some((g) => g !== 'miss')) return 'close';
  return 'different';
}

/**
 * Tebak Aku, pemain dikeluarkan: kalau ia tokoh pertanyaan yang sedang dijawab, pertanyaan itu
 * dilewati; tokoh untuk pertanyaan berikutnya dibagi ulang, melanjutkan giliran setelah tokoh sekarang.
 */
function retarget(s: Session, players: Player[], removed: string, at: string): Session {
  const order = s.players.map((p) => p.id);
  const current = s.rounds[s.qIndex].target ?? order[0];
  const after = [...order.slice(order.indexOf(current) + 1), ...order.slice(0, order.indexOf(current) + 1)];
  const startId = after.find((id) => id !== removed)!;
  const start = players.findIndex((p) => p.id === startId);
  const rounds = s.rounds.map((r, i) =>
    i > s.qIndex ? { ...r, target: players[(start + i - s.qIndex - 1) % players.length].id } : r,
  );
  const next: Session = { ...s, players, rounds };
  if (s.phase === 'answering' && current === removed) {
    rounds[s.qIndex] = { ...rounds[s.qIndex], match: 'skipped', guesses: {} };
    const last = s.qIndex >= s.questionIds.length - 1;
    return last ? { ...next, phase: 'done', endedAt: at } : { ...next, qIndex: s.qIndex + 1 };
  }
  return next;
}

/** Tebak Aku: total tebakan seluruh sesi (bukan per orang) dan pertanyaan paling mengejutkan. */
export function summarizeGuesses(s: Session) {
  const total = { exact: 0, near: 0, miss: 0 };
  const surprises: { qIndex: number; questionId: string; misses: number }[] = [];
  for (const { round, qIndex, questionId } of revealedRounds(s)) {
    const gs = Object.values(round.guesses ?? {});
    for (const g of gs) if (g !== 'none') total[g]++;
    const misses = gs.filter((g) => g === 'miss').length;
    if (misses) surprises.push({ qIndex, questionId, misses });
  }
  surprises.sort((a, b) => b.misses - a.misses || a.qIndex - b.qIndex);
  return { ...total, surprises };
}

/** Ronde yang sudah diungkap (punya hasil). */
export function revealedRounds(s: Session) {
  return s.rounds
    .map((round, qIndex) => ({ round, qIndex, questionId: s.questionIds[qIndex] }))
    .filter((r) => r.round.match !== undefined);
}

export interface Summary {
  answered: number;
  counts: Record<Match, number>;
  topics: { qIndex: number; questionId: string; starred: boolean; match: Match }[];
}

export function summarize(s: Session): Summary {
  const counts: Record<Match, number> = { same: 0, close: 0, different: 0, open: 0, skipped: 0 };
  const topics: Summary['topics'] = [];
  const rounds = revealedRounds(s);
  for (const { round, qIndex, questionId } of rounds) {
    const match = round.match!;
    counts[match]++;
    const starred = round.starredBy.length > 0;
    if (starred || match === 'different') topics.push({ qIndex, questionId, starred, match });
  }
  // Yang ditandai ★ didahulukan.
  topics.sort((a, b) => Number(b.starred) - Number(a.starred) || a.qIndex - b.qIndex);
  return { answered: rounds.length, counts, topics };
}
