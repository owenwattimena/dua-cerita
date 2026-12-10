<script lang="ts">
  import { playerColor } from '../../lib/content';
  import type { Round, Session } from '../../lib/engine/types';

  /** Dua kata putaran terakhir dibuka bersama, lalu hasilnya. */
  let { s, round }: { s: Session; round: Round } = $props();
  const k = $derived(round.kata!);
  const last = $derived(k.turns.at(-1));
  const stamp = $derived(
    k.matchedAt ? `Nyambung! +${k.points}` : k.gaveUp ? 'Menyerah' : 'Belum nyambung',
  );
  const cls = $derived(k.matchedAt ? 'same' : k.gaveUp || round.match ? 'skipped' : 'close');
</script>

{#if last && !k.gaveUp}
  <div class="pair">
    {#each s.players as p, i (p.id)}
      <div class="note center card" style="--c:{playerColor(i)};--tilt:{i % 2 ? 2 : -2}deg;--d:{i * 120}ms">
        <span class="who">{p.name}</span>
        <span class="word">{last[p.id] ?? '⏱ waktu habis'}</span>
      </div>
    {/each}
  </div>
{/if}
<div class="center"><span class="stamp {cls}">{stamp}</span></div>

{#if round.match === undefined && last}
  <div class="paper no-tape center nexthint">
    <p class="hand">Putaran {k.turns.length + 1}: cari kata yang menghubungkan</p>
    <p class="word small">{s.players.map((p) => last[p.id] ?? '⏱').join(' + ')}</p>
  </div>
{:else}
  <div class="paper no-tape">
    <p class="hand">{k.matchedAt ? `Ketemu di putaran ${k.matchedAt}!` : round.match === 'different' ? 'Batas putaran habis. Tidak apa-apa, kata berikutnya!' : 'Kata ini dilewati.'}</p>
    <p class="chain">
      {k.start}{#each k.turns as t, i}{' → '}{#if k.matchedAt === i + 1}<b>{t[s.players[0].id]}</b>{:else}{s.players.map((p) => t[p.id] ?? '⏱').join(' · ')}{/if}{/each}
    </p>
  </div>
{/if}

<style>
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .card { display: grid; gap: 6px; padding: 18px 8px; min-height: 0; animation: flip .5s var(--d) both; }
  @keyframes flip { from { transform: rotateY(90deg) rotate(var(--tilt)); opacity: 0; } to { transform: rotateY(0) rotate(var(--tilt)); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
  .who { font: 400 1rem var(--hand); color: var(--ink-soft); }
  .word { font: 800 1.35rem var(--sans); text-transform: uppercase; letter-spacing: .04em; overflow-wrap: anywhere; margin: 0; }
  .small { font-size: 1.1rem; }
  .nexthint p { margin: 0 0 6px; }
  .chain { margin: 6px 0 0; text-transform: uppercase; font-size: .9rem; letter-spacing: .03em; line-height: 1.6; }
  .paper p.hand { margin: 0; }
</style>
