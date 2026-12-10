# Rancangan: mode Kata Kita

> Versi 0.1 · 10 Desember 2026 · Status: disetujui Owen (semua usulan di §11 diterima); K1 selesai, menunggu review kata
> Tambahan untuk [PRD.md](PRD.md), berdasarkan brief "Kata Kita — Same Word Challenge". Belum ada kode.
> Tagline: **"Satu Kata, Dua Pikiran."**

## 1. Keputusan Owen (10 Des 2026)
1. Aturan **bertemu di tengah** (bukan rantai sendiri-sendiri seperti di brief).
2. Kata Kita menjadi **mode ketiga di Dua Cerita**, di samping Dua Cerita dan Tebak Aku.
3. **Memakai poin.** Ini pengecualian dari prinsip "tanpa skor" yang hanya berlaku di mode ini. Poin di sini adalah poin permainan kata, bukan ukuran kecocokan, dan layar hasil menyebutkannya dengan jelas.

## 2. Inti permainan
1. Kedua pemain melihat **kata awal** yang sama, misalnya NASI.
2. Masing-masing menulis satu kata yang berhubungan, lalu mengunci jawabannya. Jawaban tertutup sampai keduanya mengunci.
3. Kedua kata dibuka bersama.
   - **Sama** → **Nyambung!** Kata ini selesai.
   - **Beda** → putaran berikutnya.
4. Di putaran berikutnya, **keduanya melihat kedua kata sebelumnya** (MAKANAN + BERAS) dan mencari satu kata yang menghubungkan keduanya.
5. Putaran berlanjut sampai nyambung, batas putaran tercapai, atau keduanya menyerah.

Contoh:

| Putaran | Melihat | Andi | Maria | Hasil |
|---|---|---|---|---|
| 1 | NASI | MAKANAN | BERAS | belum |
| 2 | MAKANAN + BERAS | DAPUR | SAWAH | belum |
| 3 | DAPUR + SAWAH | PETANI | PETANI | **Nyambung!** |

## 3. Aturan
- **Satu kata atau frasa pendek**: maksimal 3 kata dan 30 huruf.
- **Dianggap sama** kalau setelah dinormalisasi persis sama: huruf kapital diabaikan, spasi di awal/akhir dibuang, spasi ganda dirapikan. "Padi" = "padi", tetapi "Padi" ≠ "Padinya".
- **Tidak boleh mengulang kata** yang sudah muncul di rantai kata itu, termasuk kata awal. Supaya permainan terus bergerak, aplikasi menolak kata tersebut sebelum dikunci.
- **Kunci = final**: tidak ada tombol "Ubah jawaban" di mode ini.
- **Menyerah**: kata dilewati dengan 0 poin.
  - Satu HP: satu ketukan.
  - Dua HP: semua pemain harus menekannya, sama seperti tombol "Lanjut".
- **Timer opsional**, mati secara default. Pilihannya 30 atau 60 detik per putaran. Kalau waktu habis, jawaban pemain itu tercatat "⏱ waktu habis" dan putaran dianggap belum nyambung.

## 4. Pengaturan (di layar setup, menggantikan pilihan dimensi/level)
- **Kategori kata awal**: Makanan, Hewan, Benda, Tempat, Alam, Aktivitas, Profesi, atau 🎲 Bebas (acak dari semua).
- **Jumlah kata per sesi**: 3 / 5 / 10. Poin dijumlahkan di akhir.
- **Batas putaran per kata**: 5 (Cepat) atau Tanpa batas (dengan tombol Menyerah).
- **Timer**: Mati / 30 dtk / 60 dtk.

Brief menyebut empat mode (Quick, Endless, Category, Time). Di rancangan ini keempatnya menjadi pengaturan, jadi pemain cukup memilih satu mode Kata Kita.

## 5. Poin
| Nyambung di putaran | Poin |
|---|---|
| 1 | 100 |
| 2 | 80 |
| 3 | 60 |
| 4–5 | 40 |
| 6+ (tanpa batas) | 20 |
| Tidak nyambung / menyerah | 0 |

- Poin adalah **poin bersama**, karena kedua pemain satu tim. Tidak ada poin per orang dan tidak ada yang kalah.
- Layar hasil memuat catatan kecil: *"Poin ini untuk seru-seruan, bukan ukuran kecocokan."*

## 6. Jumlah pemain
- **Versi pertama: 2 pemain saja.** Dengan 3 orang atau lebih, peluang semua menulis kata yang sama terlalu kecil. Di layar setup, pilihan Kata Kita tampil terkunci untuk grup dengan keterangan "khusus berdua".
- Varian grup bisa dipikirkan nanti, misalnya "nyambung kalau ada 2 orang yang sama".

## 7. Alur layar
- **Satu HP**:
  1. Andi menulis kata, lalu HP dioper ke Maria (layar oper yang sudah ada).
  2. Maria menulis kata.
  3. Kedua kata dibuka bersama.
- **Dua HP**: keduanya menulis bersamaan. Yang sudah mengunci melihat "Menunggu Maria…".
- **Ungkap**: dua kartu kata dibalik bersamaan.
  - Kalau sama: cap besar **"Nyambung! +60"**.
  - Kalau beda: cap "Belum nyambung", lalu tampil "Putaran 3: cari kata yang menghubungkan DAPUR + SAWAH".
- **Hasil sesi**:
  - Total poin bersama.
  - Jumlah kata yang nyambung.
  - Rantai kata lengkap setiap kata awal, misalnya NASI → (MAKANAN · BERAS) → (DAPUR · SAWAH) → **PETANI**.
  - Tombol Simpan, Bagikan, dan Main lagi.

## 8. Konten
- File `src/content/words/words.json` (subfolder supaya tidak terbaca sebagai paket pertanyaan), skema di `wordSchema.ts`: 7 kategori × 30 kata awal = **210 kata**, ditulis Claude dan direview Owen. Validasinya memakai Zod seperti konten lain.
- Kata awal sebaiknya kata benda umum yang punya banyak asosiasi (NASI, HUJAN, PASAR). Hindari yang terlalu sempit.
- Kata yang sudah pernah dimainkan didahulukan untuk tidak dipakai lagi, memakai mekanisme `dc:seen` yang sudah ada.

## 9. Perubahan teknis (ringkas)
- `Session.game = 'kata'`. Isi tiap ronde: kata awal + daftar putaran `{ answers, timedOut? }` + hasil `{ matchedAt?, points, gaveUp? }`.
- Reducer memakai event yang sudah ada: `lock` dengan jawaban teks, `next`, `end`, `remove`. Ada satu event baru: `giveup`.
- Fungsi murni baru:
  - `normalizeWord()` untuk merapikan kata sebelum dibandingkan.
  - `isRepeated()` untuk menolak kata yang sudah muncul.
  - `pointsFor(putaran)` untuk menghitung poin.
  - Semuanya disertai tes.
- Protokol realtime tidak berubah, karena aksi bernomor urut dan snapshot host tetap dipakai.
- Timer berjalan di HP masing-masing. Saat habis, HP mengunci jawaban "waktu habis" secara otomatis.
- Riwayat dan gambar bagikan mendapat varian Kata Kita.

## 10. Tahapan
| Tahap | Isi |
|---|---|
| K1 | Konten: 210 kata awal (review Owen) + skema |
| K2 | Engine: normalisasi, aturan ulang kata, poin, putaran, menyerah + tes |
| K3 | Satu HP: setup, layar tulis/oper/ungkap, hasil |
| K4 | Dua HP + timer |
| K5 | Polesan: gambar bagikan, riwayat, Tentang |

## 11. Perlu keputusan Owen
1. **Larangan mengulang kata** (usulan: ya). Tanpa aturan ini, pemain bisa langsung menulis kata awal lagi dan langsung nyambung.
2. **Gambar bagikan** boleh memuat rantai kata terbaik, misalnya NASI → … → PETANI? Selama ini gambar tidak pernah memuat isi jawaban. Kata asosiasi jarang bersifat pribadi, jadi usul saya **boleh**, khusus mode ini.
3. **Jumlah kata per sesi** 3/5/10 dengan default **5**, setuju?
4. **2 pemain saja** untuk versi pertama, setuju?
