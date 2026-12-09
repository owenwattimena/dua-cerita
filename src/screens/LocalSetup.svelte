<script lang="ts">
  import { AVAILABLE_DIMENSIONS, DIMENSION_INFO, HAS_ICEBREAKER, LEVEL_INFO, QUESTIONS, dimColor } from '../lib/content';
  import { MAX_PLAYERS, MIN_PLAYERS, isGroup } from '../lib/engine/engine';
  import type { Dimension, Level } from '../lib/engine/types';
  import { go } from '../lib/router.svelte';
  import { startLocal } from '../lib/game.svelte';
  import { storage } from '../lib/storage';

  const saved = storage.localNames();
  let names = $state<string[]>(Array.from({ length: Math.max(MIN_PLAYERS, saved.length) }, (_, i) => saved[i] ?? ''));
  /** Pilihan cepat 2/3/4; "custom" membuka tombol − / + sampai MAX_PLAYERS. */
  let custom = $state(saved.length > 4);
  const players = $derived(names.length);
  const group = $derived(isGroup(players));

  function setPlayers(n: number) {
    n = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, n));
    names = Array.from({ length: n }, (_, i) => names[i] ?? '');
  }
  let dim = $state<Dimension | 'mix'>(HAS_ICEBREAKER ? 'icebreaker' : (AVAILABLE_DIMENSIONS[0] ?? 'mix'));
  let level = $state<Level>(0);
  let count = $state(10);

  const dimensions = $derived<Dimension[]>(dim === 'mix' ? AVAILABLE_DIMENSIONS : [dim]);
  const isIce = $derived(dim === 'icebreaker');
  /** Pemanasan hanya punya Level 1. */
  const levels = $derived<Level[]>(isIce ? [1] : [level]);
  const available = $derived(
    QUESTIONS.filter(
      (q) =>
        dimensions.includes(q.dimension) &&
        levels.includes(q.level) &&
        !(group && (q.pairOnly || q.dimension === 'intimacy')),
    ).length,
  );
  const ready = $derived(names.every((n) => n.trim()) && available > 0);

  // Keintiman khusus berdua: kalau grup, pindahkan pilihan.
  $effect(() => {
    if (group && dim === 'intimacy') dim = 'mix';
  });

  function start() {
    startLocal(names.map((n) => n.trim()), { dimensions, levels, count });
    go('main');
  }
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar">
      <button class="icon-btn" aria-label="Kembali" onclick={() => go('beranda')}>←</button>
      <span class="title">Main di satu HP</span><span style="width:40px"></span>
    </div>

    <div>
      <p class="label wall">Berapa orang yang main?</p>
      <div class="row players" role="radiogroup" aria-label="Jumlah pemain">
        {#each [2, 3, 4] as n}
          <button class="chip" role="radio" aria-checked={!custom && players === n} style="--c:{!custom && players === n ? 'var(--gold)' : 'var(--paper-2)'}" onclick={() => { custom = false; setPlayers(n); }}>{n}</button>
        {/each}
        <button class="chip" role="radio" aria-checked={custom} style="--c:{custom ? 'var(--gold)' : 'var(--paper-2)'}" onclick={() => { custom = true; if (players < 5) setPlayers(5); }}>Lainnya</button>
        {#if custom}
          <span class="stepper">
            <button class="chip" aria-label="Kurangi pemain" disabled={players <= MIN_PLAYERS} onclick={() => setPlayers(players - 1)}>−</button>
            <b aria-live="polite">{players}</b>
            <button class="chip" aria-label="Tambah pemain" disabled={players >= MAX_PLAYERS} onclick={() => setPlayers(players + 1)}>+</button>
          </span>
        {/if}
      </div>
    </div>

    <div class="paper names">
      {#each names as _, i}
        <label class="label" for="n{i}">Pemain {i + 1}</label>
        <input id="n{i}" class="input" bind:value={names[i]} maxlength="20" autocomplete="off" placeholder="Nama" />
      {/each}
    </div>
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
    {#if AVAILABLE_DIMENSIONS.length < 10}
      <p class="muted soon">Dimensi lain sedang ditulis dan akan menyusul.</p>
    {/if}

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
  </div>
  <div class="desk">
    <button class="btn btn-primary" disabled={!ready} onclick={start}>Mulai</button>
  </div>
</main>

<style>
  .names { display: grid; gap: 4px; margin-top: 12px; }
  .names .label:not(:first-child) { margin-top: 10px; }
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
  .chip:disabled { opacity: .4; cursor: default; }
  .players { flex-wrap: wrap; align-items: center; gap: 8px; }
  .stepper { display: inline-flex; align-items: center; gap: 10px; margin-left: 4px; }
  .stepper b { font: 700 1.2rem var(--mono); min-width: 1.5ch; text-align: center; }
  .locked { opacity: .5; cursor: not-allowed; filter: grayscale(.4); }
</style>
