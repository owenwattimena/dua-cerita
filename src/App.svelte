<script lang="ts">
  import { router } from './lib/router.svelte';
  import About from './screens/About.svelte';
  import History from './screens/History.svelte';
  import Home from './screens/Home.svelte';
  import LocalSetup from './screens/LocalSetup.svelte';
  import Play from './screens/Play.svelte';
  import Summary from './screens/Summary.svelte';
  import TwoPhones from './screens/TwoPhones.svelte';

  const SCREENS = {
    beranda: Home,
    lokal: LocalSetup,
    main: Play,
    ringkasan: Summary,
    riwayat: History,
    tentang: About,
    'dua-hp': TwoPhones,
  } as const;
  const Screen = $derived(router.route === 'ruang' ? null : SCREENS[router.route]);
  // Dua HP: Supabase + QR baru dimuat saat ruang dibuka, supaya muat awal tetap ringan.
  const loadRoom = () => import('./screens/Room.svelte');
</script>

{#if Screen}
  <Screen />
{:else}
  {#await loadRoom()}
    <main class="dc screen"><div class="screen-body"><div class="spacer"></div><p class="hand center muted">Membuka ruang…</p><div class="spacer"></div></div></main>
  {:then mod}
    <mod.default />
  {:catch}
    <main class="dc screen"><div class="screen-body"><div class="spacer"></div><p class="center">Gagal membuka ruang. Periksa koneksi internet lalu muat ulang halaman.</p><div class="spacer"></div></div></main>
  {/await}
{/if}
