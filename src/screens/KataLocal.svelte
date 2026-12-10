<script lang="ts">
  import KataInput from '../components/kata/KataInput.svelte';
  import KataPrompt from '../components/kata/KataPrompt.svelte';
  import KataReveal from '../components/kata/KataReveal.svelte';
  import KataTimer from '../components/kata/KataTimer.svelte';
  import Progress from '../components/Progress.svelte';
  import type { Answer, Session } from '../lib/engine/types';
  import { dispatch } from '../lib/game.svelte';

  /** Kata Kita di satu HP: tulis bergantian (HP dioper), lalu kedua kata dibuka bersama. */
  let { s }: { s: Session } = $props();

  const round = $derived(s.rounds[s.qIndex]);
  const k = $derived(round.kata!);
  const turn = $derived(s.players.find((p) => !round.answers[p.id]));
  const first = $derived(Object.keys(round.answers).length === 0);
  const timer = $derived(s.config.kata?.timer ?? 0);
  const closed = $derived(round.match !== undefined);
  const last = $derived(s.qIndex >= s.questionIds.length - 1);

  let readyFor = $state<string | null>(null);
  let answer = $state<Answer | null>(null);
  const at = () => new Date().toISOString();

  function lock(a: Answer) {
    if (!turn) return;
    dispatch({ type: 'lock', qIndex: s.qIndex, playerId: turn.id, answer: a });
    readyFor = null;
    answer = null;
  }
  function next() {
    for (const p of s.players) dispatch({ type: 'next', qIndex: s.qIndex, playerId: p.id, at: at() });
  }
  function giveUp() {
    if (!confirm('Menyerah untuk kata ini? Kata ini dapat 0 poin, lalu lanjut ke kata berikutnya.')) return;
    for (const p of s.players) dispatch({ type: 'giveup', qIndex: s.qIndex, playerId: p.id });
    readyFor = null;
  }
  function end() {
    if (confirm('Akhiri permainan sekarang? Poin dihitung dari kata yang sudah dimainkan.')) dispatch({ type: 'end', at: at() });
  }
</script>

{#if s.phase === 'answering' && turn && readyFor !== turn.id}
  <!-- Layar oper HP -->
  <main class="dc screen">
    <div class="screen-body pass">
      <div class="topbar"><button class="icon-btn" aria-label="Akhiri permainan" onclick={end}>✕</button><Progress {s} /></div>
      <div class="spacer"></div>
      <p class="hand sub">{first ? `Kata ${s.qIndex + 1} · Putaran ${k.turns.length + 1}` : 'Kata sudah disimpan rapat.'}</p>
      <h2 class="hand big">{first ? `Giliran ${turn.name}` : `Berikan HP ke ${turn.name}`}</h2>
      <p class="muted">Jangan diintip dulu ya 🙈</p>
      <div class="spacer"></div>
    </div>
    <div class="desk">
      <button class="btn btn-primary" onclick={() => (readyFor = turn.id)}>Aku {turn.name}, mulai</button>
    </div>
  </main>
{:else if s.phase === 'answering' && turn}
  <!-- Menulis -->
  <main class="dc screen">
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Akhiri permainan" onclick={end}>✕</button><Progress {s} /></div>
      <KataPrompt {s} {round} />
      {#key `${s.qIndex}-${k.turns.length}-${turn.id}`}
        {#if timer}<KataTimer seconds={timer} onexpire={() => lock({ kind: 'skipped' })} />{/if}
        <KataInput {s} bind:answer onsubmit={() => answer && lock(answer)} />
      {/key}
      <p class="hand who">✍️ {turn.name}</p>
    </div>
    <div class="desk row">
      <button class="btn btn-ghost" onclick={giveUp}>Menyerah</button>
      <button class="btn btn-primary" disabled={!answer} onclick={() => answer && lock(answer)}>🔒 Kunci</button>
    </div>
  </main>
{:else if s.phase === 'reveal'}
  <!-- Ungkap -->
  <main class="dc screen">
    <div class="screen-body">
      <div class="topbar"><button class="icon-btn" aria-label="Akhiri permainan" onclick={end}>✕</button><Progress {s} /></div>
      <KataReveal {s} {round} />
    </div>
    <div class="desk">
      <button class="btn btn-primary" onclick={next}>
        {!closed ? 'Putaran berikutnya →' : last ? 'Lihat hasil →' : 'Kata berikutnya →'}
      </button>
    </div>
  </main>
{/if}

<style>
  .pass { align-items: center; text-align: center; }
  .pass .topbar { width: 100%; }
  .sub { font-size: 1.2rem; margin: 8px 0 0; color: var(--gold); font-weight: 400; }
  .big { font-size: 2.3rem; margin: 4px 0; color: var(--paper); line-height: 1.15; }
  .who { margin: 0; text-align: center; color: var(--muted); font-weight: 400; }
</style>
