<script lang="ts">
  import { router } from './lib/router.svelte';
  import About from './screens/About.svelte';
  import History from './screens/History.svelte';
  import Home from './screens/Home.svelte';
  import LocalSetup from './screens/LocalSetup.svelte';
  import Play from './screens/Play.svelte';
  import Summary from './screens/Summary.svelte';
  import Room from './screens/Room.svelte';
  import TwoPhones from './screens/TwoPhones.svelte';

  const SCREENS = {
    beranda: Home,
    lokal: LocalSetup,
    main: Play,
    ringkasan: Summary,
    riwayat: History,
    tentang: About,
    'dua-hp': TwoPhones,
    ruang: Room,
  };
  const Screen = $derived(SCREENS[router.route]);
</script>

<Screen />
