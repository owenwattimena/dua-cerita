# Catatan sesi — 9 Desember 2026

Sesi ini dimulai di repo portfolio `owenwattimena.github.io`, lalu berlanjut ke perencanaan Dua Cerita.

## A. Konteks: pekerjaan di repo portfolio (sudah selesai)
Supaya sesi baru tahu apa yang sudah terjadi di `~/owen/Projects/owenwattimena.github.io`:
1. **Review project** → ditemukan foto ijazah publik, HTML rusak, CV 24 MB, jQuery dimuat dua kali, scroll handler boros, aset tak terpakai, typo.
2. **Perbaikan** (commit `8564592`): ijazah dihapus, CV dikompres jadi ~1 MB, jQuery tunggal, IntersectionObserver, typo dan link diperbaiki.
3. **Redesign "modern klasik"**: dibuat, lalu diganti atas permintaan Owen.
4. **Redesign "cozy desk"** (commit `6ab27b2`): mengikuti gaya wallpaper MacBook Owen (meja kerja ilustrasi: papan gabus, jam, jendela pegunungan, kucing, robot, konsol "MAIN"). Tanpa Bootstrap/jQuery. Sudah di-merge ke `main` dan di-push; branch `redesign` sudah dihapus.
5. **Belum dikerjakan**: membersihkan foto ijazah dari riwayat git portfolio (butuh `git filter-repo` + force-push; Owen belum menyetujui).

Profil Owen yang relevan: sekarang bekerja sebagai **Programmer di IT rumah sakit** (nama RS tidak ditampilkan). Gaya visual yang ia sukai: hangat, ilustratif, flat (lihat wallpaper/portfolio).

## B. Dua Cerita: kronologi diskusi
1. Owen bertanya: aplikasi baru masuk repo portfolio atau repo baru? → **Rekomendasi: repo baru**, tayang di `owenwattimena.github.io/<repo>/` (seperti `kaltistik`). Catatan: GitHub Pages hanya frontend statis.
2. Owen membagikan **project brief Dua Cerita** (10 dimensi × 30 pertanyaan, 3 level, 5 jenis pertanyaan, mode dua pemain, jawaban tersembunyi lalu diungkap, tanpa label kecocokan, kerja dalam 5 tahap, jangan coding di respons pertama).
3. **Analisis tahap 1** diberikan. Poin utama:
   - Konten (300 pertanyaan) adalah pekerjaan terbesar.
   - Jawaban terbuka tidak bisa dibandingkan otomatis → tampilkan berdampingan.
   - Sesi 10–15 pertanyaan, bukan 30 sekaligus.
   - Data sensitif tetap di perangkat; tombol Lewati tanpa penilaian.
   - Spiritual & Intimacy perlu keputusan nada.
4. Owen bertanya: **bisakah pakai HP masing-masing dengan pertanyaan muncul live?** → Bisa, butuh layanan realtime. Dibandingkan Supabase Realtime / Firebase / WebRTC; **rekomendasi Supabase Realtime broadcast** (tanpa simpan data). Disarankan tetap ada mode satu HP.
5. Owen: **"pakai Supabase saja, saya punya akunnya."**
6. Claude menulis **PRD** (`docs/PRD.md`) dengan asumsi dua mode di v1.
7. Owen meminta seluruh sesi dicatat di project ini karena akan pindah sesi chat ke sini.

## C. Brief asli dari Owen (ringkas)
- Nama: **Dua Cerita** — tagline *"Kenali Ceritanya, Pahami Orangnya."*
- Pengguna: PDKT, pacaran, pasangan yang ingin saling memahami.
- Prinsip: tidak ada jawaban benar/salah; perbedaan ≠ ketidakcocokan; boleh melewati; bertahap; hasil tidak untuk menghakimi; tujuan percakapan berkualitas.
- 10 dimensi: Emotional, Financial, Spiritual, Communication, Commitment, Family, Vision & Goals, Lifestyle, Career & Growth, Intimacy & Affection.
- 3 level: Awareness, Understanding, Compatibility.
- Format: Would You Rather, Multiple Choice, Open Ended, Scenario Based, Rating Scale.
- Desain: modern, minimalis, elegan, hangat, mobile-first, tidak seperti survei/dashboard.
- Hasil boleh: kesamaan, perbedaan, dimensi dieksplorasi, topik diskusi, ringkasan jawaban. **Tidak boleh**: label pasangan ideal/tidak cocok, persentase keberhasilan.
- Tahapan kerja Owen: (1) analisis → (2) PRD, user flow, sitemap, struktur data → (3) UI/UX & sistem desain → (4) implementasi modular → (5) pengujian.
- Owen ingin produk yang benar-benar bisa dipakai, bukan sekadar prototipe visual.
