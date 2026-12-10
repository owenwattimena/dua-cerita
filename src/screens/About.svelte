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
      <p>Dua Cerita adalah permainan untuk 2–8 orang yang ingin saling mengenal lebih dalam, pelan-pelan: pasangan, teman, atau keluarga.</p>
      <ul>
        <li>Tidak ada jawaban benar atau salah.</li>
        <li>Berbeda bukan berarti tidak cocok. Perbedaan adalah bahan obrolan.</li>
        <li>Semua pertanyaan boleh dilewati, tanpa penilaian.</li>
        <li>Tidak ada skor atau persentase kecocokan. (Kata Kita punya poin bersama, khusus untuk seru-seruan.)</li>
      </ul>
    </div>
    <div class="paper no-tape">
      <h3 class="hand">Cara main</h3>
      <ul>
        <li><b>💬 Dua Cerita:</b> semua menjawab pertanyaan yang sama, lalu jawaban dibuka bersamaan dan dibandingkan.</li>
        <li><b>🔮 Tebak Aku:</b> tiap pertanyaan punya satu tokoh yang menjawab tentang dirinya, yang lain menebak. Tebakan yang meleset justru bahan cerita terbaik.</li>
        <li><b>🔤 Kata Kita</b> (berdua): tulis satu kata dari kata awal. Beda? Di putaran berikutnya cari kata yang menghubungkan kedua kata itu, sampai pikiran kalian ketemu di kata yang sama. Makin cepat nyambung, makin besar poin bersamanya.</li>
        <li><b>Satu HP:</b> HP dioper bergantian. <b>HP masing-masing:</b> satu orang membuat ruang, yang lain bergabung dengan kode atau QR.</li>
        <li>Main bertiga atau lebih, pertanyaan khusus pasangan dan dimensi Keintiman tidak dipakai.</li>
      </ul>
    </div>
    <div class="paper no-tape">
      <h3 class="hand">Privasi</h3>
      <ul>
        <li>Jawaban tidak disimpan di server mana pun. Saat main dari HP masing-masing, jawaban hanya lewat sebagai pesan antar-HP.</li>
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
