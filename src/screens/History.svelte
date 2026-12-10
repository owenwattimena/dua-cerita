<script lang="ts">
  import ShareButton from '../components/ShareButton.svelte';
  import SummaryView from '../components/SummaryView.svelte';
  import { DIMENSION_INFO, dimColor, formatNames, levelLabel, packLabel } from '../lib/content';
  import { go, router } from '../lib/router.svelte';
  import { storage } from '../lib/storage';

  let list = $state(storage.history());
  const selected = $derived(router.param ? list.find((h) => h.id === router.param) : undefined);

  const fmt = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

  function remove(id: string) {
    if (!confirm('Hapus sesi ini dari HP ini?')) return;
    storage.removeHistory(id);
    list = storage.history();
    go('riwayat');
  }
  function clearAll() {
    if (!confirm('Hapus semua riwayat di HP ini? Tidak bisa dibatalkan.')) return;
    storage.clearHistory();
    list = [];
  }
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar">
      <button class="icon-btn" aria-label="Kembali" onclick={() => go(selected ? 'riwayat' : 'beranda')}>←</button>
      <span class="title">Riwayat</span><span style="width:40px"></span>
    </div>

    {#if selected}
      <SummaryView s={selected} />
      <ShareButton s={selected} />
    {:else}
      <p class="muted info">Tersimpan hanya di HP ini.</p>
      {#if list.length === 0}
        <div class="paper center empty">
          <p class="hand">Belum ada sesi yang disimpan.</p>
          <p>Di akhir permainan, pilih “Simpan” untuk menyimpannya di sini.</p>
        </div>
      {/if}
      <div class="stack" style="gap:14px">
        {#each list as h, i}
          <button class="paper no-tape item" style="transform:rotate({[0, 0.6, -0.5][i % 3]}deg)" onclick={() => go('riwayat', h.id)}>
            <span class="row" style="justify-content:space-between">
              <b>{formatNames(h.players)}</b><small class="mono">{fmt(h.startedAt)}</small>
            </span>
            <span class="row chips">
              {#if h.config.kata}<span class="chip" style="--c:var(--dim-icebreaker)">🔤 {packLabel(h.config)}</span>{/if}{#each h.config.dimensions as d}<span class="chip" style="--c:{dimColor(d)}">{DIMENSION_INFO[d].name}</span>{/each}
              <span class="chip">{levelLabel(h.config) ? `${levelLabel(h.config)} · ` : ''}{h.questionIds.length} {h.config.kata ? "kata" : "tanya"}</span>
            </span>
          </button>
        {/each}
      </div>
    {/if}
    <div class="spacer"></div>
  </div>
  {#if selected}
    <div class="desk"><button class="btn btn-ghost" onclick={() => remove(selected.id)}>🗑 Hapus sesi ini</button></div>
  {:else if list.length}
    <div class="desk"><button class="btn btn-ghost" onclick={clearAll}>🗑 Hapus semua riwayat</button></div>
  {/if}
</main>

<style>
  .info { margin: 0; font-size: .9rem; }
  .empty p { margin: 0 0 6px; }
  .empty .hand { font-size: 1.2rem; }
  .item { width: 100%; text-align: left; border: 0; cursor: pointer; font: inherit; padding: 14px 16px; display: grid; gap: 8px; }
  .chips { flex-wrap: wrap; gap: 6px; }
  small.mono { color: var(--ink-soft); }
</style>
