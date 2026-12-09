<script lang="ts">
  import AnswerInput from '../components/AnswerInput.svelte';
  import Progress from '../components/Progress.svelte';
  import { DIMENSION_INFO, answerText, dimColor, getQuestion, playerColor, stampFor } from '../lib/content';
  import type { Answer } from '../lib/engine/types';
  import { dispatch, game } from '../lib/game.svelte';
  import { go } from '../lib/router.svelte';

  const s = $derived(game.session);
  const question = $derived(s ? getQuestion(s.questionIds[s.qIndex]) : undefined);
  const round = $derived(s?.rounds[s.qIndex]);
  /** Pemain yang belum menjawab pertanyaan ini (mode satu HP: bergantian). */
  const turn = $derived(s && round ? s.players.find((p) => !round.answers[p.id]) : undefined);
  const first = $derived(s && round ? Object.keys(round.answers).length === 0 : false);
  /** Pemain sebelumnya yang baru saja mengunci (untuk layar oper). */
  const previous = $derived.by(() => {
    if (!s || !turn) return undefined;
    const i = s.players.findIndex((p) => p.id === turn.id);
    return i > 0 ? s.players[i - 1] : undefined;
  });

  /** Siapa yang sudah menyatakan "ini aku" di layar oper. */
  let readyFor = $state<string | null>(null);
  let answer = $state<Answer | null>(null);

  $effect(() => {
    if (!s) go('beranda');
    else if (s.phase === 'done') go('ringkasan');
  });

  function lock(a: Answer) {
    if (!s || !turn) return;
    dispatch({ type: 'lock', qIndex: s.qIndex, playerId: turn.id, answer: a });
    readyFor = null;
    answer = null;
  }

  function next() {
    if (!s) return;
    const at = new Date().toISOString();
    // Satu HP: satu ketukan "Lanjut" mewakili keduanya.
    for (const p of s.players) dispatch({ type: 'next', qIndex: s.qIndex, playerId: p.id, at });
  }

  function end() {
    if (confirm('Akhiri sesi sekarang? Ringkasan dibuat dari pertanyaan yang sudah dibuka.')) {
      dispatch({ type: 'end', at: new Date().toISOString() });
    }
  }

  const starred = $derived((round?.starredBy.length ?? 0) > 0);
  function toggleStar() {
    if (!s) return;
    const on = !starred;
    for (const p of s.players) dispatch({ type: 'star', qIndex: s.qIndex, playerId: p.id, starred: on });
  }
</script>

{#if s && question && round}
  {#if s.phase === 'answering' && turn && readyFor !== turn.id}
    <!-- Layar oper HP -->
    <main class="dc screen">
      <div class="screen-body pass">
        <div class="topbar"><button class="icon-btn" aria-label="Akhiri sesi" onclick={end}>✕</button><Progress {s} /></div>
        <div class="spacer"></div>
        <svg width="170" height="150" viewBox="0 0 170 150" aria-hidden="true">
          <rect x="55" y="20" width="60" height="104" rx="12" fill="#1a1826" stroke="#efe8d8" stroke-width="4" transform="rotate(-10 85 72)" />
          <path d="M20 120 q30 -40 60 -30" fill="none" stroke="#e9b96e" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9" />
          <path d="M150 40 q-20 30 -50 30" fill="none" stroke="#e9b96e" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9" />
        </svg>
        {#if first}
          <p class="hand sub">Pertanyaan {s.qIndex + 1}</p>
          <h2 class="hand big">Giliran {turn.name}</h2>
          <p class="muted">Yang lain, jangan diintip dulu ya 🙈</p>
        {:else}
          <p class="hand sub">Jawaban {previous?.name ?? 'sebelumnya'} sudah disimpan rapat.</p>
          <h2 class="hand big">Berikan HP ke {turn.name}</h2>
          <p class="muted">{s.players.length > 2 ? 'Yang lain' : previous?.name}, jangan diintip ya 🙈</p>
        {/if}
        <div class="spacer"></div>
      </div>
      <div class="desk">
        <button class="btn btn-primary" onclick={() => (readyFor = turn.id)}>Aku {turn.name}, mulai</button>
      </div>
    </main>
  {:else if s.phase === 'answering' && turn}
    <!-- Menjawab -->
    <main class="dc screen">
      <div class="screen-body">
        <div class="topbar">
          <button class="icon-btn" aria-label="Akhiri sesi" onclick={end}>✕</button>
          <Progress {s} />
        </div>
        {#if question.sensitive}
          <div class="toast-soft">🌙 Pertanyaan ini cukup pribadi. Boleh dilewati, ya.</div>
        {/if}
        <div class="paper">
          <div class="row meta">
            <span class="chip" style="--c:{dimColor(question.dimension)}">{DIMENSION_INFO[question.dimension].name}</span>
            <span class="level-dots">{#each [1, 2, 3] as d}<i class:on={d <= question.level}></i>{/each}</span>
            <span class="spacer"></span>
            <span class="hand who">{turn.name}</span>
          </div>
          <p class="q-prompt">{question.prompt}</p>
        </div>
        {#if question.type === 'wyr'}
          <div class="toast-soft">✍️ Tidak ada pilihan yang lebih baik. Pilih yang paling “kamu”.</div>
        {/if}
        {#key `${s.qIndex}-${turn.id}`}
          <AnswerInput {question} bind:answer />
        {/key}
      </div>
      <div class="desk row">
        <button class="btn btn-ghost" onclick={() => lock({ kind: 'skipped' })}>Lewati</button>
        <button class="btn btn-primary" disabled={!answer} onclick={() => answer && lock(answer)}>🔒 Kunci</button>
      </div>
    </main>
  {:else if s.phase === 'reveal' && round.match}
    <!-- Ungkap -->
    <main class="dc screen">
      <div class="screen-body">
        <div class="topbar"><button class="icon-btn" aria-label="Akhiri sesi" onclick={end}>✕</button><Progress {s} /></div>
        <p class="prompt-small">{question.prompt}</p>
        <div class="reveal-pair" class:many={s.players.length > 2}>
          {#each s.players as p, i}
            <div class="note answer-note" style="--c:{playerColor(i)};--tilt:{i % 2 ? 2 : -2}deg">
              <span class="who">{p.name}</span>
              <span class="what">{answerText(question, round.answers[p.id])}</span>
            </div>
          {/each}
        </div>
        <div class="center"><span class="stamp {round.match === 'open' ? 'close' : round.match}">{stampFor(round.match, s.players.length)}</span></div>
        <div class="paper no-tape follow">
          <p class="hand coba">Coba bahas:</p>
          <p class="followup">{question.followUp}</p>
        </div>
        <div class="row" style="justify-content:center">
          <button class="star" aria-pressed={starred} onclick={toggleStar}>★ Mau dibahas lagi</button>
        </div>
      </div>
      <div class="desk">
        <button class="btn btn-primary" onclick={next}>
          {s.qIndex >= s.questionIds.length - 1 ? 'Lihat ringkasan →' : 'Lanjut →'}
        </button>
      </div>
    </main>
  {/if}
{/if}

<style>
  .pass { align-items: center; text-align: center; }
  .pass .topbar { width: 100%; }
  .sub { font-size: 1.2rem; margin: 8px 0 0; color: var(--gold); font-weight: 400; }
  .big { font-size: 2.3rem; margin: 4px 0; color: var(--paper); line-height: 1.15; }
  .meta { align-items: center; }
  .who { font-size: 1.1rem; color: var(--ink-soft); }
  .prompt-small { margin: 4px 0 0; font-weight: 800; font-size: 1.05rem; line-height: 1.35; }
  .follow { padding: 14px 16px; }
  .coba { margin: 0 0 6px; color: var(--ink-soft); font-weight: 400; }
  .followup { margin: 0; }
  .many .answer-note { min-height: 0; padding: 10px 12px 12px; }
  .many .answer-note :global(.what) { font-size: .92rem; }
</style>
