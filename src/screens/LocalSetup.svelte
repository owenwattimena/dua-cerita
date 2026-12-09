<script lang="ts">
  import PackPicker from '../components/PackPicker.svelte';
  import { MAX_PLAYERS, MIN_PLAYERS, isGroup } from '../lib/engine/engine';
  import type { GameKind, PackConfig } from '../lib/engine/types';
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
  let config = $state<PackConfig>();
  let available = $state(0);
  let gameKind = $state<GameKind>('cerita');
  const ready = $derived(names.every((n) => n.trim()) && available > 0 && !!config);

  function start() {
    if (config) startLocal(names.map((n) => n.trim()), config, gameKind);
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
    <PackPicker {group} bind:config bind:available bind:game={gameKind} />
  </div>
  <div class="desk">
    <button class="btn btn-primary" disabled={!ready} onclick={start}>Mulai</button>
  </div>
</main>

<style>
  .names { display: grid; gap: 4px; margin-top: 12px; }
  .names .label:not(:first-child) { margin-top: 10px; }
  .wall { color: var(--muted); }
  .chip { border: 0; cursor: pointer; font-size: .9rem; min-width: 40px; justify-content: center; min-height: 36px; }
  .chip:disabled { opacity: .4; cursor: default; }
  .players { flex-wrap: wrap; align-items: center; gap: 8px; }
  .stepper { display: inline-flex; align-items: center; gap: 10px; margin-left: 4px; }
  .stepper b { font: 700 1.2rem var(--mono); min-width: 1.5ch; text-align: center; }
</style>
