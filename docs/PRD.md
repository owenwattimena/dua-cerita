# Dua Cerita — Product Requirement Document

> *"Kenali Ceritanya, Pahami Orangnya."*
> Versi dokumen: 0.6 · 9 Desember 2026 · Status: disetujui Owen (v0.3: paket Pemanasan, v0.4: Level 0 Kenalan, v0.5: 2–8 pemain, v0.6: protokol realtime host sebagai sumber kebenaran)

---

## 1. Ringkasan

Dua Cerita adalah aplikasi web permainan dua orang untuk saling mengenal lewat pertanyaan yang bertahap. Kedua pemain menjawab secara tersembunyi, lalu jawaban dibuka bersamaan dan menjadi bahan obrolan. Hasilnya adalah percakapan, bukan skor.

Aplikasi berjalan sebagai situs statis di GitHub Pages (`owenwattimena.github.io/dua-cerita/`), dengan Supabase Realtime untuk menghubungkan dua HP.

## 2. Tujuan, non-tujuan, anti-tujuan

**Tujuan**
- Memicu percakapan yang lebih dalam dari obrolan biasa, secara bertahap dan aman.
- Bisa dimainkan berdua dari HP masing-masing (dekat atau jarak jauh), atau dari satu HP yang dioper.
- Terasa seperti permainan yang hangat, bukan formulir survei.

**Non-tujuan (versi 1)**
- Akun pengguna, login, profil.
- Menyimpan jawaban di server.
- Chat di dalam aplikasi.
- Monetisasi.

**Anti-tujuan (dianggap gagal walaupun "berfungsi")**
- Aplikasi memberi label "cocok/tidak cocok", persentase keberhasilan, atau skor kompatibilitas.
- Pemain merasa dihakimi atau dipaksa menjawab.
- Jawaban salah satu pemain terlihat sebelum keduanya mengunci jawaban.
- Jawaban sensitif tersimpan di tempat yang tidak diketahui pemain.

## 3. Pengguna

| Persona | Kebutuhan |
|---|---|
| Dua orang yang PDKT | Mulai ringan (Level 1), mudah keluar dari pertanyaan yang canggung. |
| Pasangan berpacaran | Topik yang belum pernah dibahas, terutama Level 2. |
| Pasangan serius / menuju pernikahan | Level 3: keuangan, keluarga, visi, iman. |
| Pasangan LDR | Main dari HP masing-masing sambil video call. |

## 4. Mode permainan

| Mode | Deskripsi | Butuh internet |
|---|---|---|
| **Dua HP** (utama) | Pemain A membuat ruang, B bergabung dengan kode/QR. Pertanyaan tampil bersamaan, jawaban dibuka bersamaan. | Ya (Supabase Realtime) |
| **Satu HP** | HP dioper bergantian dengan layar perantara "Berikan HP ke …". | Tidak (setelah aplikasi termuat) |

Kedua mode memakai mesin permainan yang sama. Bedanya hanya di *transport* (lokal vs realtime).

## 4a. Jumlah pemain (v0.5)
- **2 pemain (bawaan)**, pilihan cepat 3 dan 4, atau "Lainnya" dengan tombol −/+ sampai **8 pemain**.
- **Mode grup (3+ pemain)** ditujukan untuk teman dan keluarga:
  - Dimensi **Keintiman dikunci** ("khusus berdua").
  - Pertanyaan bertanda `pairOnly` (mengandaikan para pemain adalah pasangan, mis. "salah satu dari kalian", "rumah tangga kalian") tidak muncul. Pertanyaan pendapat umum tetap muncul.
- **Perbandingan** (berlaku untuk 2 pemain juga, hasilnya sama seperti sebelumnya):
  - Jawaban dilewati tidak ikut dibandingkan; kurang dari 2 jawaban = *dilewati*.
  - Ada teks bebas = *cerita* (ditampilkan berdampingan).
  - Opsi: semua sama = *sama*; grup dengan mayoritas (> separuh) sama = *dekat*; lainnya *beda*.
  - Skala: rentang 0 = *sama*, rentang 1 = *dekat*, lebih = *beda*.
- Cap di layar ungkap untuk grup: "Kompak!", "Hampir kompak", "Beragam — menarik!", "Banyak cerita".
- Mode Dua HP (M4) dirancang sebagai **satu ruang, sampai 8 HP**.

## 5. Konten

### 5.1 Struktur
- 10 dimensi × (10 pertanyaan Level 0 + 3 level × 10) = **400 pertanyaan**, ditambah 30 pertanyaan paket Pemanasan.
- Dimensi: `emotional`, `financial`, `spiritual`, `communication`, `commitment`, `family`, `vision`, `lifestyle`, `career`, `intimacy`.
- Level: `0` Kenalan (sangat ringan, ditambahkan v0.4), `1` Awareness / Kenal, `2` Understanding / Paham, `3` Compatibility / Selaras.

### 5.1a Paket Pemanasan & Level Kenalan (v0.3–v0.4)
- Paket **Pemanasan** `icebreaker` (awalan id `ice`), **30 pertanyaan lintas topik, hanya Level 1**, untuk orang yang baru pertama ketemu.
- **Level 0 "Kenalan"** di setiap dimensi: 10 pertanyaan sangat ringan per dimensi, supaya topik seperti Keuangan atau Spiritual pun bisa dimulai pelan-pelan. Level ini menjadi pilihan bawaan.
- Topik sehari-hari (makanan, akhir pekan, hobi, kebiasaan kecil); **tidak menyebut "pasangan"** atau mengandaikan sudah ada hubungan.
- Tampil paling atas di pemilihan paket dan menjadi pilihan bawaan; pilihan level disembunyikan. Tidak ikut "Campur".
- Level 1 dimensi lain memakai bahasa netral ("orang terdekat") agar tetap pas untuk yang baru PDKT.

### 5.2 Jenis pertanyaan
| Tipe | Jawaban | Bisa dibandingkan otomatis |
|---|---|---|
| `wyr` — Would You Rather | 1 dari 2 opsi | Ya: sama / beda |
| `choice` — Pilihan ganda | 1 dari 3–5 opsi | Ya: sama / beda |
| `scale` — Skala | angka 1–5 dengan label ujung | Ya: selisih 0 = sama, 1 = dekat, ≥2 = beda |
| `scenario` — Skenario | 1 dari 3–4 respons, atau teks bebas | Ya jika opsi; tidak jika teks |
| `open` — Terbuka | teks bebas (maks. 280 karakter) | Tidak, ditampilkan berdampingan |

Target komposisi per dimensi (30 pertanyaan): ±6 `wyr`, ±7 `choice`, ±6 `scale`, ±5 `scenario`, ±6 `open`. Level 1 lebih banyak `wyr`/`choice`; Level 3 lebih banyak `scenario`/`open`.

### 5.3 Pedoman penulisan
- Tidak ada opsi yang jelas "benar" secara moral. Semua opsi harus wajar dipilih orang baik.
- Hindari pertanyaan menghakimi, menjebak, atau mengungkit masa lalu secara memaksa.
- Setiap pertanyaan punya **pancingan diskusi** (`followUp`) yang muncul setelah jawaban dibuka.
- Bahasa Indonesia santai-sopan, sapaan "kamu".
- Pertanyaan Intimacy berfokus pada kedekatan emosional dan bahasa kasih, tidak eksplisit.
- Pertanyaan Spiritual memakai **bahasa lintas iman** (diputuskan Owen): membahas iman, nilai, praktik ibadah, dan makna hidup tanpa mengandaikan agama tertentu; tetap bisa dijawab orang yang tidak religius.
- Pertanyaan bisa ditandai `sensitive: true` untuk menampilkan pengingat lembut "Boleh dilewati".

### 5.4 Contoh
```json
{
  "id": "fin-2-04",
  "dimension": "financial",
  "level": 2,
  "type": "scenario",
  "prompt": "Kamu dapat bonus tak terduga 5 juta. Apa yang pertama kamu lakukan?",
  "options": ["Tabung atau investasikan", "Bayar utang/cicilan", "Bantu keluarga", "Hadiahi diri sendiri"],
  "followUp": "Dari mana kebiasaan itu terbentuk — keluarga, pengalaman, atau keputusan sendiri?",
  "sensitive": false
}
```

## 6. Alur pengguna

### 6.1 Mode Dua HP
```
Beranda
 └─ "Main dari HP masing-masing"
     ├─ [A] Buat Ruang → isi nama → Lobi (kode DC-XXXX + QR, "Menunggu pasangan…")
     └─ [B] Gabung → isi kode → isi nama → Lobi
Lobi (keduanya hadir)
 └─ [A] Pilih paket: dimensi (1 atau "Campur") + level + jumlah (10/12/15)
     └─ [A & B] tekan "Siap" → sesi dimulai
Putaran (diulang per pertanyaan)
 1. Pertanyaan tampil di kedua HP
 2. Masing-masing menjawab → "Kunci jawaban" (atau "Lewati")
 3. Status: "Menunggu Maria…" (tanpa menampilkan isi jawaban)
 4. Keduanya terkunci → Ungkap: kedua jawaban tampil + tanda sama/dekat/beda + pancingan diskusi
 5. Masing-masing bisa menandai ★ "Mau dibahas lagi"
 6. Keduanya tekan "Lanjut" → pertanyaan berikutnya
Selesai
 └─ Ringkasan → "Simpan ke riwayat di HP ini?" (ditanya, tidak otomatis) / Bagikan gambar / Main lagi (naik level)
```

### 6.2 Mode Satu HP
```
Beranda → "Main di satu HP" → isi 2 nama → pilih paket
Putaran:
 1. Layar oper: "Giliran Andi 🤝" (tap untuk mulai)
 2. Andi menjawab → kunci
 3. Layar oper: "Berikan HP ke Maria" (jawaban Andi tidak terlihat)
 4. Maria menjawab → kunci
 5. Ungkap (sama seperti mode dua HP) → Lanjut
Selesai → Ringkasan
```

### 6.3 Aturan permainan
- **Lewati**: pemain bisa melewati pertanyaan apa pun. Saat diungkap tertulis "Dilewati" tanpa penilaian. Pertanyaan yang dilewati tidak masuk hitungan sama/beda.
- **Urutan level**: paket bisa memilih level mana pun, tapi Level 3 menampilkan pengingat satu kali: "Pertanyaan di level ini lebih dalam. Main pelan-pelan, ya."
- **Pengacakan**: pertanyaan dalam paket diambil acak dari dimensi/level terpilih, mengutamakan yang belum pernah dimainkan pada perangkat itu.
- **Keluar di tengah**: sesi bisa diakhiri kapan saja; ringkasan dibuat dari pertanyaan yang sudah diungkap.
- **Persetujuan paket (Dua HP)**: host memilih paket, tamu melihatnya di lobi dan menekan "Siap" sebagai tanda setuju. Tamu bisa menekan "Usul ganti" yang meminta host memilih ulang. Untuk Level 3 kedua pemain melihat pengingat sebelum "Siap".
- **Skenario campuran**: jika satu pemain memilih opsi dan yang lain menulis teks sendiri (`allowText`), hasilnya `open` dan ditampilkan berdampingan.
- **Host keluar**: jika host terputus, tamu melihat "Menunggu Andi tersambung kembali…" selama 2 menit. Setelah itu tamu bisa menjadi host (melanjutkan dari snapshot) atau mengakhiri sesi dan melihat ringkasan.

## 7. Peta situs (layar)

```
/                      Beranda (tagline, 2 tombol mode, Riwayat, Tentang)
/#/buat                Buat ruang (nama)
/#/gabung[?kode=XXXX]  Gabung ruang (kode, nama) — link dari QR mengisi kode otomatis
/#/lobi                Lobi + pemilihan paket
/#/lokal               Setup satu HP (2 nama + paket)
/#/main                Putaran: Pertanyaan → Menunggu/Oper → Ungkap
/#/ringkasan           Ringkasan sesi
/#/riwayat             Daftar sesi tersimpan (lokal) + hapus
/#/tentang             Filosofi, prinsip, privasi
```
Hash routing dipakai agar aman di GitHub Pages (tanpa konfigurasi 404).

## 8. Ringkasan sesi

Boleh ditampilkan:
- Jumlah pertanyaan dijawab, sama, dekat, beda, dilewati.
- Dimensi dan level yang dijelajahi.
- **"Topik untuk dibahas"**: pertanyaan berjawaban beda + yang ditandai ★.
- Daftar semua pertanyaan dengan jawaban kedua pemain.

Kalimat yang dipakai bersifat netral dan mengajak, misalnya:
- "Kalian punya 6 jawaban yang sama — titik temu yang bisa dirayakan."
- "4 pertanyaan punya jawaban berbeda — bahan obrolan yang menarik."

Dilarang: persentase kecocokan, label "cocok/tidak cocok", peringkat, atau kata seperti "skor", "lulus", "gagal".

**Bagikan**: membuat gambar ringkasan (tanpa isi jawaban terbuka, hanya angka & dimensi) via Web Share API, dengan fallback unduh PNG.

## 9. Arsitektur

```
GitHub Pages (statis)                       Supabase
┌───────────────────────────┐              ┌─────────────────────────┐
│ Svelte + TS (Vite) PWA    │◄── WSS ────► │ Realtime channel        │
│  ├ content/*.json         │              │  room:DC-XXXX           │
│  ├ game engine (murni)    │              │  · broadcast (pesan)    │
│  ├ transport: local|rt    │              │  · presence (siapa ada) │
│  └ storage: localStorage  │              │ (tanpa tabel database)  │
└───────────────────────────┘              └─────────────────────────┘
```

- **Frontend**: Vite + Svelte 5 + TypeScript. PWA (service worker) agar bisa dipasang dan mode satu HP jalan offline.
- **Game engine**: fungsi murni `reduce(state, event) → state`, sama untuk kedua mode, mudah diuji.
- **Transport**:
  - `LocalTransport` — event langsung ke reducer.
  - `RealtimeTransport` — event dikirim via Supabase broadcast; kedua klien menjalankan reducer yang sama atas urutan event yang sama.
- **Konten**: `src/content/<dimension>.json`, divalidasi skema (Zod) saat build/test.
- **Penyimpanan lokal**: sesi aktif (untuk pulih setelah refresh) dan riwayat sesi.
- **Deploy**: GitHub Actions → build → GitHub Pages. `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari repo secrets (anon key memang publik; keamanan bergantung pada tidak adanya data di server).

### 9.1 Protokol realtime (v0.6: host sebagai sumber kebenaran)
Kanal: `room:<kode>`. Presence membawa `{ id, name, joinedAt }`. `joinedAt` disimpan per ruang di perangkat (`dc:room:<kode>`), jadi tetap sama saat halaman dimuat ulang.

**Host** = pemain hadir yang paling awal bergabung (setelah sesi mulai: hanya di antara pemain sesi). Tidak ada peran tetap, jadi bila host keluar, pemain berikutnya otomatis menjadi host dan melanjutkan dari snapshot terakhir yang ia punya.

| Event broadcast | Pengirim | Isi |
|---|---|---|
| `intent` | pemain → host | `{ playerId, events: [{ seq, e }] }`: aksi bernomor urut (`lock`, `unlock`, `star`, `next`, `remove`, `end`) yang belum dikonfirmasi |
| `state` | host → semua | `{ rev, session, acks }` snapshot sesi lengkap (`session = null` berarti lobi); `acks` = nomor aksi terakhir per pemain yang sudah diproses |
| `hello` | pemain yang baru tersambung | minta host menyiarkan `state` |

- **Satu reducer, satu pemutus**: hanya host yang menjalankan reducer untuk semua pemain, lalu menyiarkan snapshot dengan `rev` yang naik. Pemain menerima snapshot yang `rev`-nya lebih tinggi. Tidak perlu menggabungkan state, sehingga tidak ada konflik.
- **Pengiriman andal**: pemain langsung menerapkan aksinya di HP sendiri (terasa cepat) dan menyimpannya sebagai *pending* bernomor urut. Host memproses tiap aksi tepat sekali sesuai urutan dan mencatat nomornya di `acks`. Pemain mengirim ulang *pending* tiap 2 detik sampai `acks` memuatnya, dan menerapkan ulang *pending* di atas setiap snapshot yang diterima, sehingga layar tidak sesaat mundur. Host juga menyiarkan `state` tiap 2 detik; host pengganti mewarisi `acks` dari snapshot.
- **Pulih dari putus koneksi**: snapshot disimpan di `dc:active:<kode>`. Saat ada yang datang/pergi, setiap HP yang memegang snapshot ikut menyiarkannya dan yang `rev`-nya tertinggi menang, sehingga host yang kembali setelah terputus tidak memakai sesi basi.
- **Pemain terputus**: pemain lain melihat "X terputus" dengan tombol "Lanjut tanpa X" (event `remove`). Kurang dari 2 pemain tersisa = sesi selesai.
- **Jawaban tersembunyi**: snapshot memuat isi jawaban, tetapi UI baru menampilkannya setelah semua pemain mengunci. (Model kepercayaan: para pemain saling percaya.)
- **Urutan pertanyaan** ditentukan host saat menekan Mulai dan ikut di snapshot.
- **Kode ruang**: `DC-` + 4 karakter dari alfabet tanpa huruf/angka mirip (tanpa O/0/I/1), ±1 juta kombinasi. QR berisi tautan `#/dua-hp/<kode>` yang langsung mengisi kode. Ruang hanya ada selama ada yang terhubung; tidak ada data tersisa di server.
- **Supabase tidak tersedia**: proyek Supabase gratis dapat dijeda bila tidak aktif (perlu diverifikasi apakah koneksi Realtime dihitung aktivitas). Aplikasi menampilkan pesan jelas "Mode Dua HP sedang tidak tersedia, coba Mode Satu HP". Opsional: GitHub Actions terjadwal untuk ping berkala.
- **Batas**: maksimal 8 pemain per ruang; yang bergabung ke-9 dan seterusnya melihat "Ruang sudah penuh". Yang datang saat sesi berjalan menunggu ronde berikutnya.

## 10. Struktur data

```ts
type Dimension = 'emotional' | 'financial' | 'spiritual' | 'communication' | 'commitment'
               | 'family' | 'vision' | 'lifestyle' | 'career' | 'intimacy';
type Level = 0 | 1 | 2 | 3;
type QuestionType = 'wyr' | 'choice' | 'scale' | 'scenario' | 'open';

interface Question {
  id: string;                 // "<dim>-<level>-<nn>", contoh "fin-2-04"
  dimension: Dimension;
  level: Level;
  type: QuestionType;
  prompt: string;
  options?: string[];         // wyr: tepat 2; choice/scenario: 3–5
  scale?: { min: 1; max: 5; minLabel: string; maxLabel: string };
  allowText?: boolean;        // scenario: boleh jawaban teks sendiri
  followUp: string;
  sensitive?: boolean;
  pairOnly?: boolean;          // tidak dipakai di mode grup
}

type Answer =
  | { kind: 'option'; index: number }
  | { kind: 'scale'; value: number }
  | { kind: 'text'; text: string }
  | { kind: 'skipped' };

type Match = 'same' | 'close' | 'different' | 'open' | 'skipped';

interface Player { id: string; name: string }

interface Session {
  id: string;
  mode: 'local' | 'realtime';
  roomCode?: string;
  players: Player[];           // 2–8
  config: { dimensions: Dimension[]; levels: Level[]; count: number };
  questionIds: string[];
  rounds: Array<{
    answers: Partial<Record<string, Answer>>;   // key: playerId
    starredBy: string[];
    match?: Match;
  }>;
  qIndex: number;
  phase: 'lobby' | 'answering' | 'reveal' | 'done';
  startedAt: string;          // ISO
  endedAt?: string;
}
```

**localStorage**
- `dc:active:<roomCode|local>` → `Session` yang sedang berjalan.
- `dc:history` → `Session[]` (maks. 20, yang terlama dibuang).
- `dc:seen` → `string[]` id pertanyaan yang pernah dimainkan di perangkat ini.
- `dc:me` → `{ id, name }` untuk mengisi nama otomatis.
- `dc:room:<kode>` → `{ id, name, joinedAt }` identitas pemain di ruang itu.

## 11. Privasi & keamanan
- Jawaban hanya melewati Supabase sebagai pesan broadcast; **tidak ada tabel, tidak ada penyimpanan server**.
- Riwayat hanya di perangkat dan **tidak disimpan otomatis**: di akhir sesi pemain ditanya "Simpan ke riwayat di HP ini?", karena riwayat juga memuat jawaban pasangan (termasuk teks bebas). Halaman Riwayat punya "Hapus sesi ini" dan "Hapus semua".
- Tanpa analytics/tracking pihak ketiga di versi 1.
- Halaman Tentang menjelaskan hal di atas dengan bahasa sederhana.

## 12. Kebutuhan non-fungsional
- **Mobile-first**, nyaman dipakai satu tangan; target layar 360–430 px, tetap rapi di desktop.
- **Performa**: muat awal < 200 KB JS+CSS (di luar font), konten dimuat per dimensi bila perlu.
- **Aksesibilitas**: kontras AA, navigasi keyboard, label untuk pembaca layar, hormati `prefers-reduced-motion`.
- **Bahasa**: Bahasa Indonesia (struktur siap untuk terjemahan, tapi tidak dikerjakan di v1).
- **Browser**: Safari iOS & Chrome Android dua versi terakhir; desktop Chrome/Safari/Firefox.

## 13. Keputusan yang sudah diambil
1. **Dimensi Spiritual**: bahasa lintas iman.
2. **Penulis pertanyaan**: Claude menulis draf per dimensi, Owen mereview dan menyetujui.
3. **Tahapan**: lima tahap kerja dari brief Owen tetap berlaku (1 analisis, 2 PRD, 3 desain UI/UX, 4 implementasi, 5 pengujian). Tabel di §14 adalah **milestone M1–M8** di dalam tahap 3–5.

## 14. Milestone pengembangan
| Milestone | Isi | Selesai bila |
|---|---|---|
| M1. Fondasi | Repo `dua-cerita`, Vite + Svelte + TS, CI deploy ke Pages, skema konten + validasi | Halaman kosong tayang di `/dua-cerita/` |
| M2. Desain + draf konten awal | Sistem desain (warna, tipografi, komponen kartu), mockup layar utama. Paralel: Claude menulis draf 1 dimensi (Communication) agar desain kartu & skema diuji dengan pertanyaan sungguhan | Owen menyetujui tampilan dan gaya bahasa pertanyaan |
| M3. Engine + mode Satu HP | Reducer, alur lengkap lokal, ringkasan, riwayat | Satu sesi penuh bisa dimainkan offline |
| M4. Mode Dua HP | Supabase Realtime, lobi, kode/QR, sinkronisasi, pulih koneksi | Dua HP berbeda menyelesaikan sesi, termasuk saat satu HP sempat terputus |
| M5. Konten MVP | Lengkapi 3 dimensi × 30 pertanyaan (Communication dari M2, + Lifestyle, Vision) | Lolos validasi + direview Owen |
| M6. Uji coba nyata | Dimainkan pasangan sungguhan, perbaikan | Masukan utama sudah ditangani |
| M7. Konten lengkap | 7 dimensi sisanya (7 × 40 = 280 pertanyaan) | 400 pertanyaan dimensi + 30 Pemanasan lolos validasi + review |
| M8. Polesan | PWA install, bagikan gambar ringkasan, halaman Tentang | Siap dibagikan publik |
