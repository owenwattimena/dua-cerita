<script lang="ts">
  import { go } from '../lib/router.svelte';
</script>

<main class="dc screen">
  <div class="screen-body">
    <div class="topbar">
      <button class="icon-btn" aria-label="Kembali" onclick={() => go('beranda')}>←</button>
      <span class="title">Tentang</span><span style="width:40px"></span>
    </div>
    <div class="paper">
      <h2 class="hand">Kenali ceritanya, pahami orangnya.</h2>
      <p>Dua Cerita adalah permainan untuk dua orang yang ingin saling mengenal lebih dalam, pelan-pelan.</p>
      <ul>
        <li>Tidak ada jawaban benar atau salah.</li>
        <li>Berbeda bukan berarti tidak cocok. Perbedaan adalah bahan obrolan.</li>
        <li>Semua pertanyaan boleh dilewati, tanpa penilaian.</li>
        <li>Tidak ada skor atau persentase kecocokan.</li>
      </ul>
    </div>
    <div class="paper no-tape">
      <h3 class="hand">Privasi</h3>
      <ul>
        <li>Jawaban tidak disimpan di server mana pun.</li>
        <li>Riwayat hanya tersimpan di HP ini, dan hanya bila kalian memilih “Simpan”.</li>
        <li>Riwayat bisa dihapus kapan saja dari halaman Riwayat.</li>
        <li>Tidak ada pelacakan atau iklan.</li>
      </ul>
    </div>
    <div class="paper no-tape">
      <h3 class="hand">Pasang di HP</h3>
      <ul>
        <li><b>Android (Chrome):</b> menu ⋮ → “Tambahkan ke layar utama” atau “Instal aplikasi”.</li>
        <li><b>iPhone (Safari):</b> tombol Bagikan → “Tambah ke Layar Utama”.</li>
        <li>Setelah dipasang, mode Satu HP tetap bisa dimainkan tanpa internet.</li>
      </ul>
    </div>
  </div>
</main>

<style>
  h2 { margin: 0 0 8px; font-size: 1.4rem; }
  h3 { margin: 0 0 6px; font-size: 1.2rem; }
  p { margin: 0 0 8px; }
  ul { margin: 0; padding-left: 20px; display: grid; gap: 6px; }
</style>
