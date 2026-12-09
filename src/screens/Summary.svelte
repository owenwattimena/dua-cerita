<script lang="ts">
  import ShareButton from '../components/ShareButton.svelte';
  import SummaryView from '../components/SummaryView.svelte';
  import type { Session } from '../lib/engine/types';
  import { closeSession, game } from '../lib/game.svelte';
  import { go } from '../lib/router.svelte';
  import { storage } from '../lib/storage';

  /** Ringkasan sesi yang baru selesai. */
  const s = $derived(game.session);
  let saved = $state<'ask' | 'yes' | 'no'>('ask');

  $effect(() => {
    if (!s) go('beranda');
    else if (s.phase !== 'done') go('main');
  });

  function save() {
    storage.addHistory($state.snapshot(s) as Session);
    saved = 'yes';
  }
  function leave(to: 'lokal' | 'beranda') {
    closeSession(false); // sudah disimpan lewat save() bila dipilih
    go(to);
  }
</script>

{#if s && s.phase === 'done'}
  <main class="dc screen">
    <div class="screen-body">
      <SummaryView {s} />
      <ShareButton {s} />
      {#if saved === 'ask'}
        <div class="toast-soft">💾 Simpan sesi ini di HP ini? {s.players.length > 2 ? 'Jawaban semua pemain' : `Jawaban ${s.players[1].name}`} juga ikut tersimpan.</div>
        <div class="row">
          <button class="btn btn-paper small" onclick={save}>Simpan</button>
          <button class="btn btn-ghost small" onclick={() => (saved = 'no')}>Jangan</button>
        </div>
      {:else}
        <p class="center muted small-note">{saved === 'yes' ? '✓ Tersimpan di Riwayat HP ini.' : 'Tidak disimpan.'}</p>
      {/if}
    </div>
    <div class="desk row">
      <button class="btn btn-paper" style="flex:0 0 40%" onclick={() => leave('beranda')}>Selesai</button>
      <button class="btn btn-primary" onclick={() => leave('lokal')}>Main lagi</button>
    </div>
  </main>
{/if}

<style>
  .small { min-height: 42px; font-size: .95rem; }
  .small-note { margin: 0; font-size: .9rem; }
</style>
