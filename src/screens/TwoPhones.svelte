<script lang="ts">
  import { REALTIME_READY, newRoomCode, normalizeCode } from '../lib/room.svelte';
  import { go, router } from '../lib/router.svelte';
  import { storage } from '../lib/storage';

  // Kode dari QR (#/dua-hp/DC-XXXX) langsung terisi.
  const fromLink = normalizeCode(router.param ?? '');
  let name = $state(storage.me()?.name ?? '');
  let code = $state(fromLink ?? '');
  let joining = $state(!!fromLink);
  const validCode = $derived(normalizeCode(code));

  function enter(roomCode: string) {
    storage.setMe({ id: storage.me()?.id ?? '', name: name.trim() });
    go('ruang', roomCode);
  }
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar">
      <button class="icon-btn" aria-label="Kembali" onclick={() => go('beranda')}>←</button>
      <span class="title">Main dari HP masing-masing</span><span style="width:40px"></span>
    </div>

    {#if !REALTIME_READY}
      <div class="paper center">
        <p class="hand big">Belum tersedia</p>
        <p>Mode ini belum disambungkan ke server. Sementara itu, kalian bisa main di satu HP yang dioper bergantian.</p>
      </div>
    {:else}
      <div class="paper names">
        <label class="label" for="me">Namamu</label>
        <input id="me" class="input" bind:value={name} maxlength="20" autocomplete="off" placeholder="Nama" />
      </div>

      {#if joining}
        <div class="paper names">
          <label class="label" for="code">Kode ruang</label>
          <input id="code" class="input code" bind:value={code} maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="DC-XXXX" />
          <p class="muted hint">Minta kodenya dari temanmu, atau pindai QR di HP-nya.</p>
        </div>
      {:else}
        <p class="muted">Satu orang membuat ruang, yang lain bergabung dengan kode atau QR. Bisa 2 sampai 8 HP.</p>
      {/if}
    {/if}
  </div>
  <div class="desk row">
    {#if !REALTIME_READY}
      <button class="btn btn-primary" onclick={() => go('lokal')}>📱 Main di satu HP</button>
    {:else if joining}
      <button class="btn btn-paper" style="flex:0 0 40%" onclick={() => (joining = false)}>Batal</button>
      <button class="btn btn-primary" disabled={!name.trim() || !validCode} onclick={() => validCode && enter(validCode)}>Gabung</button>
    {:else}
      <button class="btn btn-paper" style="flex:0 0 40%" disabled={!name.trim()} onclick={() => (joining = true)}>Gabung</button>
      <button class="btn btn-primary" disabled={!name.trim()} onclick={() => enter(newRoomCode())}>Buat ruang</button>
    {/if}
  </div>
</main>

<style>
  .big { font-size: 1.6rem; margin: 0 0 8px; }
  .names { display: grid; gap: 4px; }
  .code { font: 700 1.4rem var(--mono); letter-spacing: .12em; text-transform: uppercase; }
  .hint { margin: 6px 0 0; font-size: .85rem; }
  p { margin: 0; }
</style>
