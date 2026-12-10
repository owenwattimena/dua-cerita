<script lang="ts">
  /** Hitung mundur per putaran. Pasang ulang komponen (lewat {#key}) untuk memulai lagi. */
  let { seconds, onexpire }: { seconds: number; onexpire: () => void } = $props();
  let left = $state(0);
  $effect(() => {
    left = seconds;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left === 0) {
        clearInterval(id);
        onexpire();
      }
    }, 250);
    return () => clearInterval(id);
  });
</script>

<div class="timer" class:low={left <= 5} role="timer" aria-label="Sisa waktu {left} detik">
  <span class="bar" style="width:{(left / seconds) * 100}%"></span>
  <b>⏱ {left}</b>
</div>

<style>
  .timer { position: relative; height: 30px; border-radius: 999px; background: var(--paper-2); overflow: hidden; display: grid; place-items: center; }
  .bar { position: absolute; left: 0; top: 0; bottom: 0; background: var(--gold); transition: width .25s linear; }
  .low .bar { background: var(--orange, #f0875a); }
  b { position: relative; font: 800 .95rem var(--mono); color: var(--ink); }
</style>
