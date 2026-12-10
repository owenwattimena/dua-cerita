<script lang="ts">
  import { playerColor } from '../../lib/content';
  import type { Round, Session } from '../../lib/engine/types';

  /** Kata acuan putaran ini: kata awal, atau dua kata putaran sebelumnya (bertemu di tengah). */
  let { s, round }: { s: Session; round: Round } = $props();
  const k = $derived(round.kata!);
  const last = $derived(k.turns.at(-1));
</script>

<p class="hand step">Kata {s.qIndex + 1} · Putaran {k.turns.length + 1}</p>
{#if !last}
  <div class="paper center start">
    <p class="label">Kata awal</p>
    <p class="word big">{k.start}</p>
  </div>
  <p class="muted center hint">Tulis satu kata yang langsung terpikir.</p>
{:else}
  <p class="hand link">Cari kata yang menghubungkan…</p>
  <div class="pair">
    {#each s.players as p, i (p.id)}
      <div class="note center ref" style="--c:{playerColor(i)};--tilt:{i % 2 ? 2 : -2}deg">
        <span class="who">{p.name}</span>
        <span class="word">{last[p.id] ?? '⏱'}</span>
      </div>
      {#if i === 0}<span class="plus" aria-hidden="true">+</span>{/if}
    {/each}
  </div>
{/if}
{#if k.turns.length}
  <p class="chain muted">{k.start}{#each k.turns as t}{' → '}{s.players.map((p) => t[p.id] ?? '⏱').join(' · ')}{/each}</p>
{/if}

<style>
  .step { margin: 0; color: var(--gold); font-size: 1.1rem; font-weight: 400; }
  .start { display: grid; gap: 4px; padding: 22px 16px; }
  .start .label { margin: 0; }
  .word { font: 800 1.5rem var(--sans); text-transform: uppercase; letter-spacing: .04em; overflow-wrap: anywhere; }
  .big { font-size: 2.4rem; margin: 0; }
  .hint { margin: 0; font-size: .9rem; }
  .link { margin: 0; font-size: 1.15rem; color: var(--paper); font-weight: 400; }
  .pair { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; }
  .ref { display: grid; gap: 4px; padding: 14px 8px; min-height: 0; }
  .ref .word { font-size: 1.15rem; }
  .who { font: 400 .95rem var(--hand); color: var(--ink-soft); }
  .plus { font: 800 1.6rem var(--sans); color: var(--gold); }
  .chain { margin: 0; font-size: .8rem; text-transform: uppercase; letter-spacing: .03em; }
</style>
