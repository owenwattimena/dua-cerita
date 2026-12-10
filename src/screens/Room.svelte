<script lang="ts">
  import QRCode from 'qrcode';
  import { untrack } from 'svelte';
  import AnswerInput from '../components/AnswerInput.svelte';
  import PackPicker from '../components/PackPicker.svelte';
  import KataInput from '../components/kata/KataInput.svelte';
  import KataPrompt from '../components/kata/KataPrompt.svelte';
  import KataReveal from '../components/kata/KataReveal.svelte';
  import KataTimer from '../components/kata/KataTimer.svelte';
  import Progress from '../components/Progress.svelte';
  import RevealView from '../components/RevealView.svelte';
  import ShareButton from '../components/ShareButton.svelte';
  import SummaryView from '../components/SummaryView.svelte';
  import { DIMENSION_INFO, dimColor, getQuestion, playerColor } from '../lib/content';
  import { MAX_PLAYERS, MIN_PLAYERS, isGroup } from '../lib/engine/engine';
  import type { Answer, GameKind, PackConfig, Session } from '../lib/engine/types';
  import { backToLobby, forgetRoom, hostId, isHost, joinRoom, leaveRoom, normalizeCode, room, send, startRoomSession } from '../lib/room.svelte';
  import { go, router } from '../lib/router.svelte';
  import { storage } from '../lib/storage';

  const code = normalizeCode(router.param ?? '');
  const name = storage.me()?.name?.trim();

  $effect(() => {
    if (!code || !name) {
      go('dua-hp', code ?? undefined);
      return;
    }
    untrack(() => joinRoom(code, name));
    // Pindah layar (mis. tombol kembali browser): putuskan kanal, sesi tetap tersimpan.
    return () => leaveRoom();
  });

  const s = $derived(room.session);
  const me = $derived(room.me);
  const host = $derived(isHost());
  const hostName = $derived(room.members.find((m) => m.id === hostId())?.name);
  const present = $derived(new Set(room.members.map((m) => m.id)));
  const inSession = $derived(!!s && !!me && s.players.some((p) => p.id === me.id));
  const question = $derived(s ? getQuestion(s.questionIds[s.qIndex]) : undefined);
  const round = $derived(s?.rounds[s.qIndex]);
  const mine = $derived(me && round ? round.answers[me.id] : undefined);
  /** Tebak Aku: tokoh pertanyaan ini, dan apakah aku sedang menebak. */
  const target = $derived(s?.game === 'tebak' && round?.target ? s.players.find((p) => p.id === round.target) : undefined);
  const guessing = $derived(!!target && !!me && target.id !== me.id);
  // Kata Kita
  const kata = $derived(s?.game === 'kata');
  const k = $derived(round?.kata);
  const others = $derived(s && me ? s.players.filter((p) => p.id !== me.id) : []);
  const iGaveUp = $derived(!!me && !!k?.giveUpBy.includes(me.id));
  const theyGaveUp = $derived(others.filter((p) => k?.giveUpBy.includes(p.id)));
  const lastKata = $derived(!!s && s.qIndex >= s.questionIds.length - 1);
  function giveUp() {
    if (!s || !me) return;
    if (!theyGaveUp.length && !confirm('Ajak menyerah untuk kata ini? Kata dilewati (0 poin) kalau semua setuju.')) return;
    send({ type: 'giveup', qIndex: s.qIndex, playerId: me.id });
  }
  const absent = $derived(s ? s.players.filter((p) => !present.has(p.id)) : []);

  // Lobi
  const link = $derived(code ? `${location.origin}${location.pathname}#/dua-hp/${code}` : '');
  let qr = $state('');
  $effect(() => {
    if (link) QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: '#1a1826', light: '#efe8d8' } }).then((u) => (qr = u));
  });
  let config = $state<PackConfig>();
  let available = $state(0);
  let gameKind = $state<GameKind>('cerita');
  const lobbyCount = $derived(Math.min(room.members.length, MAX_PLAYERS));

  let answer = $state<Answer | null>(null);
  const at = () => new Date().toISOString();

  function lock(a: Answer) {
    if (!s || !me) return;
    send({ type: 'lock', qIndex: s.qIndex, playerId: me.id, answer: a });
    answer = null;
  }
  function end() {
    if (s && confirm('Akhiri sesi untuk semua? Ringkasan dibuat dari pertanyaan yang sudah dibuka.')) send({ type: 'end', at: at() });
  }
  function leave() {
    if (s && s.phase !== 'done' && !confirm('Keluar dari ruang? Yang lain bisa melanjutkan tanpamu.')) return;
    forgetRoom();
    go('beranda');
  }
  const starred = $derived(!!me && !!round?.starredBy.includes(me.id));

  let saved = $state<'ask' | 'yes' | 'no'>('ask');
  $effect(() => {
    if (s?.phase !== 'done') saved = 'ask';
  });
  function save() {
    if (s) storage.addHistory($state.snapshot(s) as Session);
    saved = 'yes';
  }
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      /* tidak apa-apa */
    }
  }
</script>

<main class="dc screen">
  {#if room.status === 'error'}
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Kembali" onclick={leave}>←</button><span class="title">{code}</span><span style="width:40px"></span></div>
      <div class="spacer"></div>
      <div class="paper center">
        <p class="hand big">Server sedang tidak bisa dihubungi</p>
        <p>Cek koneksi internet lalu coba lagi. Atau main di satu HP yang dioper bergantian — itu tetap jalan tanpa internet.</p>
      </div>
      <div class="spacer"></div>
    </div>
    <div class="desk row">
      <button class="btn btn-paper" style="flex:0 0 40%" onclick={() => code && name && joinRoom(code, name)}>Coba lagi</button>
      <button class="btn btn-primary" onclick={() => go('lokal')}>📱 Satu HP</button>
    </div>
  {:else if room.status === 'full'}
    <div class="screen-body">
      <div class="spacer"></div>
      <div class="paper center">
        <p class="hand big">Ruang sudah penuh</p>
        <p>Ruang {code} sudah berisi {MAX_PLAYERS} pemain. Buat ruang baru, atau tunggu ronde berikutnya.</p>
      </div>
      <div class="spacer"></div>
    </div>
    <div class="desk"><button class="btn btn-primary" onclick={leave}>Kembali</button></div>
  {:else if !s}
    <!-- Lobi -->
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Keluar" onclick={leave}>←</button><span class="title">Ruang</span><span style="width:40px"></span></div>
      <div class="paper center lobby">
        <p class="label">Kode ruang</p>
        <button class="room-code" onclick={copyCode} title="Salin tautan">{code}</button>
        {#if qr}<img class="qr" src={qr} alt="QR untuk bergabung ke {code}" width="180" height="180" />{/if}
        <p class="muted small-note">Pindai QR atau masukkan kode di “Main dari HP masing-masing”.</p>
      </div>

      <div>
        <p class="label wall">Di ruang ini ({lobbyCount}/{MAX_PLAYERS})</p>
        <div class="members">
          {#each room.members.slice(0, MAX_PLAYERS) as m, i (m.id)}
            <span class="chip" style="--c:{playerColor(i)}">{m.name}{m.id === hostId() ? ' 👑' : ''}{m.id === me?.id ? ' (kamu)' : ''}</span>
          {/each}
          {#if room.status !== 'online'}<span class="muted small-note">menyambung…</span>{/if}
        </div>
      </div>

      {#if host}
        <PackPicker group={isGroup(lobbyCount)} bind:config bind:available bind:game={gameKind} />
      {:else if room.status === 'online'}
        <div class="paper no-tape center"><p class="hand">Menunggu {hostName ?? 'pembuat ruang'} memilih paket…</p></div>
      {/if}
    </div>
    {#if host}
      <div class="desk">
        <button class="btn btn-primary" disabled={lobbyCount < MIN_PLAYERS || !config || available === 0} onclick={() => config && startRoomSession(config, gameKind)}>
          {lobbyCount < MIN_PLAYERS ? 'Menunggu pemain lain…' : `Mulai (${lobbyCount} orang)`}
        </button>
      </div>
    {/if}
  {:else if !inSession}
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Keluar" onclick={leave}>←</button><span class="title">{code}</span><span style="width:40px"></span></div>
      <div class="spacer"></div>
      <div class="paper center">
        <p class="hand big">Sesi sedang berjalan</p>
        <p>{s.players.map((p) => p.name).join(', ')} sedang bermain. Kamu bisa ikut di ronde berikutnya.</p>
      </div>
      <div class="spacer"></div>
    </div>
  {:else if s.phase === 'done'}
    <div class="screen-body">
      <SummaryView {s} />
      <ShareButton {s} />
      {#if saved === 'ask'}
        <div class="toast-soft">💾 Simpan sesi ini di HP ini? Jawaban {s.players.length > 2 ? 'semua pemain' : 'temanmu'} juga ikut tersimpan.</div>
        <div class="row">
          <button class="btn btn-paper small" onclick={save}>Simpan</button>
          <button class="btn btn-ghost small" onclick={() => (saved = 'no')}>Jangan</button>
        </div>
      {:else}
        <p class="center muted small-note">{saved === 'yes' ? '✓ Tersimpan di Riwayat HP ini.' : 'Tidak disimpan.'}</p>
      {/if}
    </div>
    <div class="desk row">
      <button class="btn btn-paper" style="flex:0 0 40%" onclick={leave}>Selesai</button>
      <button class="btn btn-primary" onclick={backToLobby}>Main lagi</button>
    </div>
  {:else if kata && round && k && me}
    <!-- Kata Kita -->
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Akhiri permainan" onclick={end}>✕</button><Progress {s} /></div>
      {#if room.status === 'offline'}
        <div class="toast-soft">📡 Koneksi terputus. Menyambung ulang… katamu tidak hilang.</div>
      {/if}
      {#each absent as p (p.id)}
        <div class="toast-soft away">
          <span>📴 {p.name} terputus.</span>
          <button class="btn btn-ghost small" onclick={() => send({ type: 'remove', playerId: p.id, at: at() })}>Akhiri tanpa {p.name}</button>
        </div>
      {/each}
      {#if s.phase === 'answering'}
        {#if theyGaveUp.length && !iGaveUp}
          <div class="toast-soft">🏳️ {theyGaveUp.map((p) => p.name).join(', ')} mengajak menyerah untuk kata ini. Tekan Menyerah kalau setuju.</div>
        {:else if iGaveUp}
          <div class="toast-soft">🏳️ Menunggu {others.map((p) => p.name).join(', ')} setuju menyerah… atau tetap tulis katamu.</div>
        {/if}
        <KataPrompt {s} {round} />
        {#if !mine}
          {#key `${s.qIndex}-${k.turns.length}`}
            {#if s.config.kata?.timer}<KataTimer seconds={s.config.kata.timer} onexpire={() => !mine && lock({ kind: 'skipped' })} />{/if}
            <KataInput {s} bind:answer onsubmit={() => answer && lock(answer)} />
          {/key}
        {:else}
          <div class="center locked-word">
            <p class="hand big">🔒 Katamu terkunci</p>
            <p class="muted">Menunggu {others.filter((p) => !round.answers[p.id]).map((p) => p.name).join(', ') || 'yang lain'}…</p>
          </div>
        {/if}
      {:else}
        <KataReveal {s} {round} />
      {/if}
    </div>
    <div class="desk row">
      {#if s.phase === 'answering' && !mine}
        <button class="btn btn-ghost" disabled={iGaveUp} onclick={giveUp}>Menyerah</button>
        <button class="btn btn-primary" disabled={!answer} onclick={() => answer && lock(answer)}>🔒 Kunci</button>
      {:else if s.phase === 'answering'}
        <button class="btn btn-ghost" disabled={iGaveUp} onclick={giveUp}>Menyerah</button>
      {:else if round.nextBy.includes(me.id)}
        <button class="btn btn-paper" disabled>Menunggu {others.filter((p) => !round.nextBy.includes(p.id)).map((p) => p.name).join(', ')}…</button>
      {:else}
        <button class="btn btn-primary" onclick={() => send({ type: 'next', qIndex: s.qIndex, playerId: me.id, at: at() })}>
          {round.match === undefined ? 'Putaran berikutnya →' : lastKata ? 'Lihat hasil →' : 'Kata berikutnya →'}
        </button>
      {/if}
    </div>
  {:else if question && round && me}
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Akhiri sesi" onclick={end}>✕</button><Progress {s} /></div>
      {#if room.status === 'offline'}
        <div class="toast-soft">📡 Koneksi terputus. Menyambung ulang… jawabanmu tidak hilang.</div>
      {/if}
      {#each absent as p (p.id)}
        <div class="toast-soft away">
          <span>📴 {p.name} terputus.</span>
          <button class="btn btn-ghost small" onclick={() => send({ type: 'remove', playerId: p.id, at: at() })}>Lanjut tanpa {p.name}</button>
        </div>
      {/each}

      {#if s.phase === 'answering' && !mine}
        {#if guessing && target}
          <p class="hand guess-label">🔮 Tebak jawaban {target.name}:</p>
        {:else if target}
          <p class="hand guess-label">🔮 Giliranmu! Jawab tentang dirimu, yang lain menebak.</p>
        {/if}
        {#if question.sensitive}
          <div class="toast-soft">🌙 Pertanyaan ini cukup pribadi. Boleh dilewati, ya.</div>
        {/if}
        <div class="paper">
          <div class="row meta">
            <span class="chip" style="--c:{dimColor(question.dimension)}">{DIMENSION_INFO[question.dimension].name}</span>
            <span class="level-dots">{#each [1, 2, 3] as d}<i class:on={d <= question.level}></i>{/each}</span>
          </div>
          <p class="q-prompt">{question.prompt}</p>
        </div>
        {#if question.type === 'wyr' && !guessing}
          <div class="toast-soft">✍️ Tidak ada pilihan yang lebih baik. Pilih yang paling “kamu”.</div>
        {/if}
        {#key s.qIndex}
          <AnswerInput {question} bind:answer guess={guessing} />
        {/key}
      {:else if s.phase === 'answering'}
        <div class="spacer"></div>
        <div class="center">
          <p class="hand big">🔒 {guessing ? 'Tebakanmu terkunci' : 'Jawabanmu terkunci'}</p>
          <p class="muted">Menunggu yang lain…</p>
        </div>
        <div class="members center-row">
          {#each s.players as p, i (p.id)}
            <span class="chip" style="--c:{round.answers[p.id] ? playerColor(i) : 'var(--paper-2)'}">{round.answers[p.id] ? '✓' : '…'} {p.name}</span>
          {/each}
        </div>
        <div class="spacer"></div>
      {:else}
        <RevealView {s} {question} {round} />
        <div class="row" style="justify-content:center">
          <button class="star" aria-pressed={starred} onclick={() => send({ type: 'star', qIndex: s.qIndex, playerId: me.id, starred: !starred })}>★ Mau dibahas lagi</button>
        </div>
      {/if}
    </div>
    <div class="desk row">
      {#if s.phase === 'answering' && !mine}
        <button class="btn btn-ghost" onclick={() => lock({ kind: 'skipped' })}>Lewati</button>
        <button class="btn btn-primary" disabled={!answer} onclick={() => answer && lock(answer)}>🔒 Kunci</button>
      {:else if s.phase === 'answering'}
        <button class="btn btn-paper" onclick={() => send({ type: 'unlock', qIndex: s.qIndex, playerId: me.id })}>Ubah jawaban</button>
      {:else if round.nextBy.includes(me.id)}
        <button class="btn btn-paper" disabled>Menunggu {s.players.filter((p) => !round.nextBy.includes(p.id)).map((p) => p.name).join(', ')}…</button>
      {:else}
        <button class="btn btn-primary" onclick={() => send({ type: 'next', qIndex: s.qIndex, playerId: me.id, at: at() })}>
          {s.qIndex >= s.questionIds.length - 1 ? 'Lihat ringkasan →' : 'Lanjut →'}
        </button>
      {/if}
    </div>
  {/if}
</main>

<style>
  .big { font-size: 1.6rem; margin: 0 0 8px; }
  p { margin: 0; }
  .lobby { display: grid; justify-items: center; gap: 8px; }
  .room-code { font: 700 2.2rem var(--mono); letter-spacing: .12em; background: none; border: 0; color: inherit; cursor: pointer; }
  .qr { border-radius: 8px; image-rendering: pixelated; }
  .members { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .center-row { justify-content: center; }
  .wall { color: var(--muted); }
  .small { min-height: 42px; font-size: .95rem; }
  .small-note { font-size: .85rem; }
  .meta { align-items: center; }
  .locked-word { padding: 24px 0; }
  .guess-label { margin: 0; font-size: 1.3rem; color: var(--gold); font-weight: 400; }
  .away { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
</style>
