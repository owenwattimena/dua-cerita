<script lang="ts">
  import { answerText, playerColor, stampFor } from '../lib/content';
  import type { Question } from '../content/schema';
  import type { Round, Session } from '../lib/engine/types';

  /** Jawaban semua pemain + cap + saran obrolan. Dipakai Satu HP dan Dua HP. */
  let { s, question, round }: { s: Session; question: Question; round: Round } = $props();
</script>

<p class="prompt-small">{question.prompt}</p>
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

<style>
  .who { font-size: 1.1rem; color: var(--ink-soft); }
  .prompt-small { margin: 4px 0 0; font-weight: 800; font-size: 1.05rem; line-height: 1.35; }
  .follow { padding: 14px 16px; }
  .coba { margin: 0 0 6px; color: var(--ink-soft); font-weight: 400; }
  .followup { margin: 0; }
  .many .answer-note { min-height: 0; padding: 10px 12px 12px; }
  .many .answer-note :global(.what) { font-size: .92rem; }
</style>
