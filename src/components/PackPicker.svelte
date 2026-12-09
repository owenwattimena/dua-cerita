<script lang="ts">
  import { AVAILABLE_DIMENSIONS, DIMENSION_INFO, HAS_ICEBREAKER, LEVEL_INFO, QUESTIONS, dimColor } from '../lib/content';
  import type { Dimension, GameKind, Level, PackConfig } from '../lib/engine/types';

  /** Pemilih paket (dimensi, level, jumlah). Mengeluarkan config + jumlah pertanyaan tersedia. */
  let {
    group,
    config = $bindable(),
    available = $bindable(0),
    game = $bindable<GameKind>('cerita'),
    showGame = true,
  }: { group: boolean; config?: PackConfig; available?: number; game?: GameKind; showGame?: boolean } = $props();

  let dim = $state<Dimension | 'mix'>(HAS_ICEBREAKER ? 'icebreaker' : (AVAILABLE_DIMENSIONS[0] ?? 'mix'));
  let level = $state<Level>(0);
  let count = $state(10);

  const dimensions = $derived<Dimension[]>(
    dim === 'mix' ? AVAILABLE_DIMENSIONS.filter((d) => !(group && d === 'intimacy')) : [dim],
  );
  const isIce = $derived(dim === 'icebreaker');
  /** Pemanasan hanya punya Level 1. */
  const levels = $derived<Level[]>(isIce ? [1] : [level]);

  $effect(() => {
    // Keintiman khusus berdua: kalau grup, pindahkan pilihan.
    if (group && dim === 'intimacy') dim = 'mix';
  });
  $effect(() => {
    config = { dimensions, levels, count };
    available = QUESTIONS.filter(
      (q) =>
        dimensions.includes(q.dimension) &&
        levels.includes(q.level) &&
        !(group && (q.pairOnly || q.dimension === 'intimacy')) &&
        !(game === 'tebak' && q.type === 'open'),
    ).length;
  });
</script>

{#if showGame}
<p class="hand ask">Mau main apa?</p>
<div class="notes" role="radiogroup" aria-label="Mode main">
  <button class="note pick" role="radio" aria-checked={game === 'cerita'} style="--c:var(--paper);--tilt:-1deg" onclick={() => (game = 'cerita')}>
    <b>💬 Dua Cerita</b><small>Semua menjawab, lalu dibandingkan.</small>
  </button>
  <button class="note pick" role="radio" aria-checked={game === 'tebak'} style="--c:var(--gold);--tilt:1deg" onclick={() => (game = 'tebak')}>
    <b>🔮 Tebak Aku</b><small>Satu menjawab tentang dirinya, yang lain menebak.</small>
  </button>
</div>
{/if}

{#if group}
  <div class="toast-soft">👨‍👩‍👧 Mode grup: pertanyaan khusus pasangan dan dimensi Keintiman tidak dipakai.</div>
{/if}

<p class="hand ask">Mau ngobrol soal apa?</p>
<div class="notes" role="radiogroup" aria-label="Paket">
  {#if HAS_ICEBREAKER}
    <button class="note pick wide" role="radio" aria-checked={isIce} style="--c:{dimColor('icebreaker')};--tilt:-.8deg" onclick={() => (dim = 'icebreaker')}>
      <b>{DIMENSION_INFO.icebreaker.emoji} Pemanasan</b><small>Baru pertama ketemu? Mulai dari sini — ringan dan santai.</small>
    </button>
  {/if}
  {#each AVAILABLE_DIMENSIONS as d, i}
    {@const locked = group && d === 'intimacy'}
    <button class="note pick" class:locked role="radio" aria-checked={dim === d} disabled={locked} style="--c:{dimColor(d)};--tilt:{i % 2 ? 1 : -1.5}deg" onclick={() => (dim = d)}>
      <b>{locked ? '🔒 ' : ''}{DIMENSION_INFO[d].name}</b><small>{locked ? 'khusus berdua' : `${DIMENSION_INFO[d].emoji} ${DIMENSION_INFO[d].hint}`}</small>
    </button>
  {/each}
  {#if AVAILABLE_DIMENSIONS.length > 1}
    <button class="note pick" role="radio" aria-checked={dim === 'mix'} style="--c:var(--paper);--tilt:-.5deg" onclick={() => (dim = 'mix')}>
      <b>Campur</b><small>🎲 acak dari semua</small>
    </button>
  {/if}
</div>

{#if !isIce}
  <div>
    <p class="label wall">Seberapa dalam?</p>
    <div class="row" role="radiogroup" aria-label="Level">
      {#each [0, 1, 2, 3] as const as l}
        <button class="opt lvl" role="radio" aria-checked={level === l} style="--c:var(--gold)" onclick={() => (level = l)}>
          <b>{LEVEL_INFO[l].name}</b>
          <span class="level-dots">{#each [1, 2, 3] as d}<i class:on={d <= l}></i>{/each}</span>
        </button>
      {/each}
    </div>
  </div>
{/if}
{#if !isIce && level === 3}
  <div class="toast-soft">🌙 Pertanyaan di level ini lebih dalam. Main pelan-pelan, ya.</div>
{/if}

<div class="row count">
  <span class="label wall" style="margin:0">Jumlah pertanyaan</span>
  <span class="row" style="gap:6px" role="radiogroup" aria-label="Jumlah">
    {#each [10, 12, 15] as n}
      <button class="chip" role="radio" aria-checked={count === n} style="--c:{count === n ? 'var(--gold)' : 'var(--paper-2)'}" onclick={() => (count = n)}>{n}</button>
    {/each}
  </span>
</div>
{#if available < count}
  <p class="muted soon">Baru ada {available} pertanyaan untuk pilihan ini.</p>
{/if}

<style>
  .ask { margin: 4px 0 0; font-size: 1.15rem; color: var(--gold); font-weight: 400; }
  .notes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .pick { border: 0; text-align: left; cursor: pointer; display: grid; gap: 4px; font: inherit; }
  .pick small { font-size: .8rem; }
  .wide { grid-column: 1 / -1; }
  .pick[aria-checked='true'] { outline: 3px solid var(--paper); outline-offset: 2px; }
  .soon { margin: 0; font-size: .85rem; }
  .wall { color: var(--muted); }
  .lvl { flex: 1; min-width: 0; flex-direction: column; justify-content: center; gap: 4px; padding: 10px 6px; font-size: .9rem; }
  .count { align-items: center; justify-content: space-between; }
  .chip { border: 0; cursor: pointer; font-size: .9rem; min-width: 40px; justify-content: center; min-height: 36px; }
  .locked { opacity: .5; cursor: not-allowed; filter: grayscale(.4); }
</style>
