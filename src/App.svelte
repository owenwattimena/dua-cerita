<script lang="ts">
  // M1: halaman sementara. Layar sesungguhnya dibangun di M3.
  import communication from './content/communication.json';
</script>

<main class="dc screen">
  <div class="body">
    <h1 class="hand">Dua Cerita</h1>
    <p class="hand tagline">Kenali ceritanya, pahami orangnya.</p>
    <div class="paper">
      <p>Sedang dibangun. {communication.length} pertanyaan Komunikasi sudah siap.</p>
    </div>
  </div>
  <div class="desk">
    <button class="btn btn-primary" disabled>Segera hadir</button>
  </div>
</main>

<style>
  .screen { min-height: 100dvh; display: flex; flex-direction: column; max-width: 480px; margin: 0 auto; }
  .body { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 24px; text-align: center; }
  h1 { font-size: 2.8rem; margin: 0; color: var(--paper); }
  .tagline { margin: 0 0 24px; font-weight: 400; font-size: 1.2rem; color: var(--gold); }
  .paper p { margin: 0; font-weight: 600; }
  .btn:disabled { opacity: .7; cursor: default; }
</style>
