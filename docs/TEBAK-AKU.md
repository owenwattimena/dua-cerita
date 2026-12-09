# Rancangan: mode Tebak Aku

> Versi 0.1 · 9 Desember 2026 · Status: disetujui Owen (semua usulan di §8 diterima)
> Tambahan untuk [PRD.md](PRD.md). Belum ada kode.

## 1. Inti permainan
Tiap pertanyaan punya satu **tokoh**. Tokoh menjawab tentang dirinya sendiri, pemain lain **menebak** jawaban tokoh. Setelah semua mengunci, jawaban tokoh dibuka bersama tebakan semua orang.

Serunya bukan di benar-salah, tapi di obrolan saat tebakannya meleset: *"Kok kamu kira aku pilih itu?"*

## 2. Posisi di aplikasi
- Mode permainan baru di layar setup, di samping mode yang sudah ada:
  - **Dua Cerita**: semua menjawab, lalu dibandingkan (yang sekarang).
  - **Tebak Aku**: satu menjawab, yang lain menebak.
- Jalan di **Satu HP** dan **Dua HP**, untuk 2–8 pemain. Aturan mode grup tetap berlaku (Keintiman dan `pairOnly` dikunci kalau 3 orang atau lebih).
- Pilihan paket (dimensi, level, jumlah) sama persis dengan yang sudah ada.

## 3. Alur satu pertanyaan
1. **Tokoh bergilir** urut pemain: pertanyaan 1 untuk Andi, pertanyaan 2 untuk Maria, dan seterusnya.
2. **Tokoh** melihat pertanyaan seperti biasa dan menjawab tentang dirinya.
3. **Penebak** melihat label *"Tebak jawaban Maria"* di atas pertanyaan yang sama, lalu memilih jawaban yang menurutnya akan dipilih Maria.
4. Semua mengunci, lalu dibuka: jawaban tokoh di kertas besar, tebakan tiap penebak di bawahnya dengan cap kecil **Tepat / Hampir / Meleset**.
5. "Coba bahas" memakai `followUp` yang sudah ada, ditambah ajakan khusus kalau ada yang meleset, misalnya *"Maria, ceritakan kenapa jawabanmu itu."*

**Satu HP:** urutan oper sama seperti sekarang. Tokoh menjawab dulu, lalu HP dioper ke para penebak. Layar oper tetap menjaga jawaban tokoh tertutup.

## 4. Konten: memakai 430 pertanyaan yang ada
Tidak perlu menulis ulang pertanyaan, karena labelnya cukup menjadi *"Tebak jawaban Maria:"* di atas pertanyaan asli.

| Tipe | Dipakai? | Cara menilai tebakan |
|---|---|---|
| `wyr`, `choice` | ya | opsi sama → Tepat, beda → Meleset |
| `scale` | ya | selisih 0 → Tepat, 1 → Hampir, ≥2 → Meleset |
| `scenario` | ya | sama dengan `choice`. Kalau tokoh menulis jawaban sendiri, tebakan otomatis "Lain dari dugaan" |
| `open` | **tidak** | jawaban teks bebas tidak bisa ditebak |

Kalau tokoh menekan **Lewati**, pertanyaan itu dibuka tanpa penilaian.

Hasil hitung (T1): 355 dari 430 pertanyaan bisa dipakai (83%).

## 5. Tanpa skor (sesuai prinsip PRD)
- **Tidak ada** papan peringkat, poin, atau label "paling kenal".
- Cap per tebakan hanya untuk obrolan saat itu.
- **Ringkasan** menampilkan:
  - Jumlah Tepat / Hampir / Meleset untuk keseluruhan sesi, bukan per orang.
  - **"Paling mengejutkan"**: pertanyaan yang tebakannya meleset paling jauh. Ini yang paling layak dibahas lagi.
  - Pertanyaan yang ditandai ★.

## 6. Perubahan teknis (ringkas)
- `Session.game: 'cerita' | 'tebak'` (default `'cerita'`, jadi riwayat lama tetap terbaca).
- `Round.target?: string` berisi id tokoh, ditentukan saat sesi dibuat.
- Event `lock` dipakai ulang: jawaban tokoh dan tebakan disimpan di `answers` yang sama, dan tokohnya bisa dikenali dari `target`. Reducer, protokol realtime, kirim ulang, dan host migration tidak berubah.
- Fungsi baru `judgeGuess(q, targetAnswer, guess)` menghasilkan `'exact' | 'near' | 'miss' | 'none'`, ditambah tesnya.
- `pickQuestions` menerima filter tipe supaya `open` tidak ikut.
- **Pemain dikeluarkan** (`remove`) saat ia tokoh: pertanyaan itu ditutup sebagai dilewati dan permainan lanjut.
- Gambar bagikan: varian judul "Tebak Aku", tetap tanpa isi jawaban.

## 7. Tahapan
| Tahap | Isi |
|---|---|
| T1 | Engine: `game`, `target`, `judgeGuess`, filter konten + tes |
| T2 | Satu HP: pilih mode, layar tokoh/penebak, ungkap, ringkasan |
| T3 | Dua HP: layar yang sama lewat ruang realtime |
| T4 | Polesan: gambar bagikan, Tentang, uji di HP sungguhan |

## 8. Perlu keputusan Owen
1. **Ringkasan**: cukup total Tepat/Hampir/Meleset untuk keseluruhan sesi (usulan), atau boleh per orang? Per orang terasa lebih "game", tapi mendekati skor.
2. **Urutan tokoh**: bergilir tetap (usulan), atau acak?
3. **Nama mode**: "Tebak Aku", atau ada nama lain yang lebih kena?
