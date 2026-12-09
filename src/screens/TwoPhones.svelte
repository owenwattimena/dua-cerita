<script lang="ts">
  import { go } from '../lib/router.svelte';
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar">
      <button class="icon-btn" aria-label="Kembali" onclick={() => go('beranda')}>←</button>
      <span class="title">Main berdua</span><span style="width:40px"></span>
    </div>
    <div class="spacer"></div>
    <div class="paper center">
      <p class="hand big">Segera hadir</p>
      <p>Main dari HP masing-masing sedang dibangun. Sementara itu, kalian bisa main di satu HP yang dioper bergantian.</p>
    </div>
    <div class="spacer"></div>
  </div>
  <div class="desk"><button class="btn btn-primary" onclick={() => go('lokal')}>📱 Main di satu HP</button></div>
</main>

<style>
  .big { font-size: 1.6rem; margin: 0 0 8px; }
  p { margin: 0; }
</style>
