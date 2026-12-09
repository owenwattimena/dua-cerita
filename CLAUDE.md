# Dua Cerita — catatan untuk sesi Claude

Aplikasi web permainan dua orang untuk saling mengenal lewat pertanyaan bertahap.
Spesifikasi lengkap: [docs/PRD.md](docs/PRD.md). Riwayat diskusi: [docs/SESSION-NOTES.md](docs/SESSION-NOTES.md).

## Cara bekerja dengan Owen
- Komunikasi dalam **Bahasa Indonesia**.
- **Tanya dulu sebelum commit dan push.** Owen biasanya menjawab "ya, commit" / "push".
- Owen ingin pengerjaan **bertahap** (lihat PRD §14) dan tidak langsung coding sebelum tahap sebelumnya disetujui.
- Owen adalah programmer IT rumah sakit (Laravel, PHP, CodeIgniter, Flutter, jQuery). Svelte/TypeScript adalah pilihan Claude, jelaskan seperlunya.

## Keputusan yang sudah diambil
- Repo terpisah `dua-cerita`, tayang di GitHub Pages: `https://owenwattimena.github.io/dua-cerita/` (akun GitHub: `owenwattimena`).
- Realtime pakai **Supabase** (Owen sudah punya akun). Hanya Realtime broadcast + presence, **tanpa tabel database**; jawaban tidak disimpan di server.
- Dua mode di versi pertama: **Dua HP** (utama, kode ruang + QR) dan **Satu HP** (dioper bergantian).
- Stack (pilihan Claude, belum dikoreksi Owen): Vite + Svelte 5 + TypeScript, PWA, hash routing, konten JSON divalidasi Zod, deploy via GitHub Actions.
- Tanpa skor/persentase/label "cocok". Ringkasan hanya: sama / dekat / beda / dilewati + topik untuk dibahas.

- Dimensi Spiritual memakai **bahasa lintas iman**.
- **Claude menulis draf 300 pertanyaan** per dimensi, Owen mereview.
- Penomoran: "Tahap 1–5" = tahap kerja dari brief Owen; tabel PRD §14 = milestone **M1–M8** (di dalam tahap 3–5).

## Status
- **Tahap 1 (analisis)**: selesai.
- **Tahap 2 (PRD)**: `docs/PRD.md` v0.2 **disetujui Owen** (9 Des 2026), termasuk perbaikan protokol realtime idempoten, riwayat tidak disimpan otomatis, kasus host keluar, risiko Supabase dijeda.
- **Tahap 3 (desain)**: `design/index.html` + `design/tokens.css` v0.1, gaya "cozy desk" seperti portfolio Owen, **menunggu review Owen**. `tokens.css` akan dipakai ulang di aplikasi.
- Belum ada kode aplikasi. Repo GitHub belum dibuat.

## Langkah berikutnya
Tahap 3: desain UI/UX & sistem desain (milestone M2), paralel dengan draf konten dimensi Communication (30 pertanyaan) untuk direview Owen. M1 (fondasi repo) boleh dikerjakan setelah Owen setuju.
