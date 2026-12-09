<script lang="ts">
  import { go } from '../lib/router.svelte';
  import { game } from '../lib/game.svelte';
  import { formatNames } from '../lib/content';
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar"><span></span><button class="btn-link" onclick={() => go('riwayat')}>Riwayat</button></div>
    <svg class="hero" width="300" height="230" viewBox="0 0 300 230" aria-hidden="true">
      <rect x="70" y="8" width="160" height="110" rx="10" fill="#1a1826" stroke="#4a3628" stroke-width="8" />
      <circle cx="190" cy="44" r="16" fill="#efdd86" /><circle cx="198" cy="38" r="14" fill="#1a1826" />
      <path d="M74 112 L120 70 L150 95 L180 66 L226 112Z" fill="#3a3552" />
      <line x1="150" y1="8" x2="150" y2="118" stroke="#4a3628" stroke-width="5" />
      <rect x="0" y="182" width="300" height="48" fill="#9a7250" /><rect x="0" y="182" width="300" height="8" fill="#b88c66" />
      <g transform="translate(78 138)"><rect width="44" height="46" rx="8" fill="#eeb0c6" stroke="#2a2530" stroke-width="3" /><path d="M44 12 q16 0 16 14 t-16 14" fill="none" stroke="#2a2530" stroke-width="3" /><path class="steam" d="M12 -6 q6 -8 0 -16 M24 -6 q6 -8 0 -16" stroke="#e9e4f080" stroke-width="3" fill="none" stroke-linecap="round" /></g>
      <g transform="translate(176 138)"><rect width="44" height="46" rx="8" fill="#7fb0e8" stroke="#2a2530" stroke-width="3" /><path d="M0 12 q-16 0 -16 14 t16 14" fill="none" stroke="#2a2530" stroke-width="3" /><path class="steam" d="M14 -6 q6 -8 0 -16 M26 -6 q6 -8 0 -16" stroke="#e9e4f080" stroke-width="3" fill="none" stroke-linecap="round" /></g>
      <g transform="translate(130 160) rotate(-6)"><rect width="40" height="26" rx="3" fill="#efe8d8" stroke="#2a2530" stroke-width="2" /><text x="20" y="18" font-family="Kalam" font-weight="700" font-size="13" text-anchor="middle" fill="#2a2530">?</text></g>
    </svg>
    <div class="center">
      <h1 class="hand">Dua Cerita</h1>
      <p class="hand tagline">Kenali ceritanya, pahami orangnya.</p>
    </div>
    <div class="spacer"></div>
    <p class="center muted note">Tidak ada jawaban benar atau salah.<br />Hanya dua cerita yang saling mendengar.</p>
  </div>
  <div class="desk stack">
    {#if game.session}
      <button class="btn btn-primary" onclick={() => go(game.session!.phase === 'done' ? 'ringkasan' : 'main')}>
        ▶ Lanjutkan sesi {formatNames(game.session.players)}
      </button>
    {/if}
    <button class="btn {game.session ? 'btn-paper' : 'btn-primary'}" onclick={() => go('dua-hp')}>📱📱 Main dari HP masing-masing</button>
    <button class="btn btn-paper" onclick={() => go('lokal')}>📱 Main di satu HP</button>
    <button class="btn-link" onclick={() => go('tentang')}>Tentang Dua Cerita</button>
  </div>
</main>

<style>
  .hero { display: block; margin: 8px auto 0; max-width: 100%; height: auto; }
  h1 { font-size: 2.6rem; margin: 0; color: var(--paper); }
  .tagline { margin: 4px 0 0; font-size: 1.2rem; color: var(--gold); font-weight: 400; }
  .note { margin: 0; font-size: .92rem; }
  .steam { animation: rise 3s ease-in-out infinite; }
  @keyframes rise { 50% { opacity: .3; transform: translateY(-3px); } }
</style>
