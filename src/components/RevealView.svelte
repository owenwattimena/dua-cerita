<script lang="ts">
  import { answerText, guessLabel, guessStamp, playerColor, stampFor } from '../lib/content';
  import type { Question } from '../content/schema';
  import type { Round, Session } from '../lib/engine/types';

  /** Jawaban semua pemain + cap + saran obrolan. Dipakai Satu HP dan Dua HP. */
  let { s, question, round }: { s: Session; question: Question; round: Round } = $props();

  const targetIdx = $derived(s.game === 'tebak' && round.target ? s.players.findIndex((p) => p.id === round.target) : -1);
  const target = $derived(targetIdx >= 0 ? s.players[targetIdx] : undefined);
  const targetAnswer = $derived(target ? round.answers[target.id] : undefined);
  const anyMiss = $derived(Object.values(round.guesses ?? {}).includes('miss'));
</script>

<p class="prompt-small">{question.prompt}</p>
{#if target}
  <!-- Tebak Aku -->
  <div class="note answer-note target" style="--c:{playerColor(targetIdx)};--tilt:-1.5deg">
    <span class="who">Jawaban {target.name}</span>
    <span class="what">{answerText(question, targetAnswer)}</span>
  </div>
  {#if round.match}
    <div class="center"><span class="stamp {round.match === 'open' ? 'close' : round.match}">{guessStamp(round.match)}</span></div>
  {/if}
  <div class="guesses">
    {#each s.players as p, i (p.id)}
      {#if p.id !== target.id}
        {@const g = round.guesses?.[p.id]}
        <div class="guess">
          <span class="dot" style="--c:{playerColor(i)}"></span>
          <span class="g-who">{p.name} menebak</span>
          <span class="g-what">{answerText(question, round.answers[p.id])}</span>
          <span class="g-tag {g ?? 'none'}">{guessLabel(g, targetAnswer)}</span>
        </div>
      {/if}
    {/each}
  </div>
  <div class="paper no-tape follow">
    <p class="hand coba">Coba bahas:</p>
    <p class="followup">{anyMiss ? `${target.name}, ceritakan kenapa jawabanmu itu. ` : ''}{question.followUp}</p>
  </div>
{:else}
<div class="reveal-pair" class:many={s.players.length > 2}>
  {#each s.players as p, i}
    <div class="note answer-note" style="--c:{playerColor(i)};--tilt:{i % 2 ? 2 : -2}deg">
      <span class="who">{p.name}</span>
      <span class="what">{answerText(question, round.answers[p.id])}</span>
    </div>
  {/each}
</div>
{#if round.match}
  <div class="center"><span class="stamp {round.match === 'open' ? 'close' : round.match}">{stampFor(round.match, s.players.length)}</span></div>
{/if}
<div class="paper no-tape follow">
  <p class="hand coba">Coba bahas:</p>
  <p class="followup">{question.followUp}</p>
</div>
{/if}

<style>
  .target { min-height: 0; }
  .target :global(.what) { font-size: 1.15rem; }
  .guesses { display: grid; gap: 8px; }
  .guess { display: grid; grid-template-columns: auto 1fr auto; grid-template-rows: auto auto; column-gap: 10px; align-items: center; background: var(--paper-2); color: var(--ink); border-radius: 12px; padding: 10px 12px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--c); grid-row: span 2; }
  .g-who { font-size: .8rem; color: var(--ink-soft); }
  .g-what { grid-column: 2; font-weight: 700; }
  .g-tag { grid-column: 3; grid-row: 1 / span 2; font: 700 .75rem var(--sans); text-transform: uppercase; letter-spacing: .04em; padding: 4px 8px; border-radius: 999px; color: var(--ink); background: var(--match-skipped); }
  .g-tag.exact { background: var(--match-same); }
  .g-tag.near { background: var(--match-close); }
  .g-tag.miss { background: var(--match-different); }
  .who { font-size: 1.1rem; color: var(--ink-soft); }
  .prompt-small { margin: 4px 0 0; font-weight: 800; font-size: 1.05rem; line-height: 1.35; }
  .follow { padding: 14px 16px; }
  .coba { margin: 0 0 6px; color: var(--ink-soft); font-weight: 400; }
  .followup { margin: 0; }
  .many .answer-note { min-height: 0; padding: 10px 12px 12px; }
  .many .answer-note :global(.what) { font-size: .92rem; }
</style>
