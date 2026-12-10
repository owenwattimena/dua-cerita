<script lang="ts">
  import { MAX_WORD_LENGTH } from '../../content/words/wordSchema';
  import { isRepeated, normalizeWord, validWord } from '../../lib/engine/kata';
  import type { Answer, Session } from '../../lib/engine/types';

  /** Isian satu kata. `answer` terisi hanya bila kata sah (tidak kosong, tidak terlalu panjang, belum muncul). */
  let {
    s,
    answer = $bindable(null),
    onsubmit,
  }: { s: Session; answer?: Answer | null; onsubmit?: () => void } = $props();

  let text = $state('');
  const n = $derived(normalizeWord(text));
  const repeated = $derived(n.length > 0 && isRepeated(s, s.qIndex, n));
  const tooLong = $derived(n.length > 0 && !validWord(n));
  $effect(() => {
    answer = n && !repeated && !tooLong ? { kind: 'text', text: n } : null;
  });
</script>

<input
  class="input word"
  bind:value={text}
  maxlength={MAX_WORD_LENGTH + 10}
  autocomplete="off"
  autocapitalize="characters"
  spellcheck="false"
  enterkeyhint="done"
  placeholder="Kata kamu"
  aria-label="Kata kamu"
  aria-invalid={repeated || tooLong}
  onkeydown={(e) => e.key === 'Enter' && answer && onsubmit?.()}
/>
{#if repeated}
  <p class="warn">Kata ini sudah muncul. Cari kata lain, ya.</p>
{:else if tooLong}
  <p class="warn">Cukup satu kata atau frasa pendek (maks. 3 kata).</p>
{:else}
  <p class="muted tip">Huruf besar/kecil tidak berpengaruh. Setelah dikunci, tidak bisa diubah.</p>
{/if}

<style>
  .word { font: 800 1.4rem var(--sans); text-transform: uppercase; letter-spacing: .05em; text-align: center; padding: 16px; }
  .warn { margin: 0; color: var(--orange, #f0875a); font-size: .9rem; text-align: center; }
  .tip { margin: 0; font-size: .85rem; text-align: center; }
</style>
