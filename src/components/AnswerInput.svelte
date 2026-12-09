<script lang="ts">
  import type { Answer, Question } from '../lib/engine/types';
  import { dimColor } from '../lib/content';

  /** `guess`: menebak jawaban orang lain, jadi tanpa opsi tulis sendiri. */
  let { question, answer = $bindable(null), guess = false }: { question: Question; answer?: Answer | null; guess?: boolean } = $props();

  const MAX = 280;
  let option = $state<number | null>(null);
  let value = $state<number | null>(null);
  let text = $state('');
  let writeOwn = $state(false);

  const keys = 'ABCDE';
  const usesText = $derived(question.type === 'open' || writeOwn);

  const current = $derived.by((): Answer | null => {
    if (usesText) return text.trim() ? { kind: 'text', text: text.trim() } : null;
    if (question.type === 'scale') return value === null ? null : { kind: 'scale', value };
    return option === null ? null : { kind: 'option', index: option };
  });

  $effect(() => {
    answer = current;
  });

  function pick(i: number) {
    option = i;
    writeOwn = false;
  }
</script>

<div class="answer" style="--c:{dimColor(question.dimension)}">
  {#if question.type === 'wyr' && question.options}
    <div class="wyr" role="radiogroup" aria-label="Pilihan">
      {#each question.options as label, i}
        <button class="opt note" style="--tilt:{i ? 2 : -2}deg" role="radio" aria-checked={option === i} onclick={() => pick(i)}>{label}</button>
      {/each}
      <span class="wyr-or" aria-hidden="true">atau</span>
    </div>
  {:else if question.type === 'scale' && question.scale}
    <div class="scale" role="radiogroup" aria-label="Skala 1 sampai 5">
      {#each [1, 2, 3, 4, 5] as n}
        <button role="radio" aria-checked={value === n} onclick={() => (value = n)}>{n}</button>
      {/each}
    </div>
    <div class="scale-labels on-wall"><span>{question.scale.minLabel}</span><span>{question.scale.maxLabel}</span></div>
  {:else if question.options}
    <div class="stack" role="radiogroup" aria-label="Pilihan">
      {#each question.options as label, i}
        <button class="opt" role="radio" aria-checked={option === i && !writeOwn} onclick={() => pick(i)}>
          <span class="key">{keys[i]}</span>{label}
        </button>
      {/each}
      {#if question.allowText && !guess}
        <button class="opt" role="radio" aria-checked={writeOwn} onclick={() => { writeOwn = true; option = null; }}>
          <span class="key">✎</span>Tulis jawabanku sendiri
        </button>
      {/if}
    </div>
  {/if}

  {#if usesText}
    <div class="paper no-tape write">
      <textarea class="textarea" maxlength={MAX} bind:value={text} placeholder="Tulis di sini…" aria-label="Jawabanmu"></textarea>
      <div class="counter">{text.length}/{MAX}</div>
    </div>
  {/if}
</div>

<style>
  .answer { display: grid; gap: 12px; }
  .on-wall { color: var(--muted); }
  .write { padding: 14px 16px; }
</style>
