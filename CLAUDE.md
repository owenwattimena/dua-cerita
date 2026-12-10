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
- Tanpa skor/persentase/label "cocok". Ringkasan hanya: sama / dekat / beda / dilewati + topik untuk dibahas. **Pengecualian:** mode Kata Kita memakai poin bersama (keputusan Owen, 10 Des 2026), dengan catatan "bukan ukuran kecocokan".

- Dimensi Spiritual memakai **bahasa lintas iman**.
- **Claude menulis draf pertanyaan** per dimensi (Level 0 Kenalan 10 + Level 1–3 masing-masing 10), Owen mereview. Paket umum `icebreaker` tampil sebagai "Pemanasan".
- Penomoran: "Tahap 1–5" = tahap kerja dari brief Owen; tabel PRD §14 = milestone **M1–M8** (di dalam tahap 3–5).

## Status
- **Tahap 1 (analisis)**: selesai.
- **Tahap 2 (PRD)**: `docs/PRD.md` v0.2 **disetujui Owen** (9 Des 2026), termasuk perbaikan protokol realtime idempoten, riwayat tidak disimpan otomatis, kasus host keluar, risiko Supabase dijeda.
- **Tahap 3 (desain)**: `design/index.html` + `design/tokens.css` v0.1, gaya "cozy desk" seperti portfolio Owen, **menunggu review Owen**. `tokens.css` akan dipakai ulang di aplikasi.
- Konten **lengkap (M5 + M7)**: 430 pertanyaan = Pemanasan 30 (`icebreaker.json`) + 10 dimensi × 40 (Level 0–3 × 10). Spiritual lintas iman; Keintiman tidak eksplisit. Urutan tampil dimensi di `src/lib/content.ts` (ringan → pribadi).
- **M1 (fondasi)**: Vite 8 + Svelte 5 + TS, skema Zod (`src/content/schema.ts`) + tes Vitest, workflow `.github/workflows/deploy.yml`, `base: '/dua-cerita/'`. **Selesai**: tayang di https://owenwattimena.github.io/dua-cerita/ (Pages source: GitHub Actions). Remote pakai SSH; CLI `gh` tidak terpasang, cek status Actions lewat API publik.
- **M3 (engine + Satu HP)**: selesai di lokal. Engine murni `src/lib/engine/` (reduce, compare, summarize, pickQuestions) + 25 tes; layar di `src/screens/`, state di `src/lib/game.svelte.ts`, localStorage di `src/lib/storage.ts`, hash router `src/lib/router.svelte.ts`. 
- **M8 (polesan)**: PWA via `vite-plugin-pwa` (ikon di `public/`, font Google di-cache, Satu HP jalan offline), bagikan gambar ringkasan `src/lib/shareImage.ts` (canvas 1080×1350, tanpa isi jawaban; Web Share API, cadangan unduh PNG), halaman Tentang + cara pasang.
- **Pemain 2–8** (PRD v0.5): mode grup (3+) mengunci Keintiman dan membuang 26 pertanyaan `pairOnly`; `compare()` menerima daftar jawaban; label cap grup di `stampFor()`.
- **M4 (Dua HP)**: selesai, tayang, dan sudah dicoba Owen di dua HP sungguhan (9 Des 2026): lancar. `src/lib/room.svelte.ts` (Supabase Realtime, host sebagai sumber kebenaran: `intent` bernomor urut → host, `state {rev, session, acks}` → semua; host migration; kirim ulang tiap 2 dtk), layar `TwoPhones.svelte` (buat/gabung, `#/dua-hp/<kode>` dari QR) + `Room.svelte` (`#/ruang/<kode>`: lobi, main, ringkasan). Komponen bersama `PackPicker`, `RevealView`. Proyek Supabase `ythcfvrafuvugrjrlvgx` (Tokyo); kunci di `.env.local` + repo secrets. Uji e2e multi-HP di scratchpad (tidak di repo).
- **Tebak Aku** ([docs/TEBAK-AKU.md](docs/TEBAK-AKU.md), disetujui): T1–T4 selesai: engine (`Session.game`, `Round.target/guesses`, `judgeGuess`, `summarizeGuesses`), Satu HP, Dua HP, gambar bagikan + Tentang. Mode dipilih di `PackPicker`.
- **Kata Kita** ([docs/KATA-KITA.md](docs/KATA-KITA.md), disetujui): mode asosiasi kata 2 pemain, aturan bertemu di tengah, poin 100/80/60/40/20. K1 (210 kata awal di `src/content/words/`) dan K2 (engine `src/lib/engine/kata.ts`: `Round.kata`, event `giveup`, kunci final, larangan ulang kata) selesai. K3 (Satu HP: `src/screens/KataLocal.svelte`, komponen `src/components/kata/`, pengaturan di `PackPicker`, ringkasan di `SummaryView`) selesai. K4 (Dua HP di `Room.svelte`, menyerah = ajakan yang harus disetujui semua) selesai. K5 selesai: gambar bagikan dengan rantai terbaik, Tentang, Riwayat. Muat awal 73 KB gzip: Supabase + QR dimuat saat ruang dibuka (`App.svelte`, `src/lib/roomCode.ts`); zod hanya di tes (aturan kata di `wordRules.ts`).
- Perintah: `npm run dev`, `npm test`, `npm run check`, `npm run build`.

## Langkah berikutnya
M6: uji coba nyata oleh Owen (Satu HP dan Dua HP di HP sungguhan).
