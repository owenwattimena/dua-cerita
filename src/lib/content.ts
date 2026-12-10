import type { Dimension, Level, Question } from '../content/schema';
import type { Answer, Guess, Match } from './engine/types';

// Semua file konten dimuat. Dengan 300 pertanyaan ukurannya masih kecil (±100 KB mentah).
const files = import.meta.glob<{ default: Question[] }>('../content/*.json', { eager: true });

export const QUESTIONS: Question[] = Object.values(files).flatMap((m) => m.default);
const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
export const getQuestion = (id: string) => byId.get(id);

const present = new Set(QUESTIONS.map((q) => q.dimension));
/** Paket Pemanasan tersedia? (ditampilkan paling atas, terpisah) */
export const HAS_ICEBREAKER = present.has('icebreaker');
/** Dimensi utama yang sudah punya konten (tanpa Pemanasan). */
/** Urutan tampil: dari yang paling ringan ke yang paling pribadi. */
const DISPLAY_ORDER: Dimension[] = [
  'communication', 'lifestyle', 'vision', 'family', 'emotional',
  'career', 'commitment', 'financial', 'spiritual', 'intimacy',
];
export const AVAILABLE_DIMENSIONS = DISPLAY_ORDER.filter((d) => present.has(d));

export const DIMENSION_INFO: Record<Dimension, { name: string; emoji: string; hint: string }> = {
  icebreaker: { name: 'Pemanasan', emoji: '👋', hint: 'ringan, untuk yang baru kenal' },
  emotional: { name: 'Emosi', emoji: '💗', hint: 'perasaan & cara memulihkan diri' },
  financial: { name: 'Keuangan', emoji: '🪙', hint: 'uang & kebiasaan' },
  spiritual: { name: 'Spiritual', emoji: '🕯️', hint: 'iman, nilai & makna' },
  communication: { name: 'Komunikasi', emoji: '💬', hint: 'cara bicara & bertengkar' },
  commitment: { name: 'Komitmen', emoji: '🤝', hint: 'janji & kesetiaan' },
  family: { name: 'Keluarga', emoji: '🏡', hint: 'rumah & orang-orang terdekat' },
  vision: { name: 'Visi & Tujuan', emoji: '🧭', hint: 'mau ke mana' },
  lifestyle: { name: 'Gaya Hidup', emoji: '☕', hint: 'hari-hari biasa' },
  career: { name: 'Karier', emoji: '🌱', hint: 'kerja & bertumbuh' },
  intimacy: { name: 'Keintiman', emoji: '🫶', hint: 'kedekatan & bahasa kasih' },
};

export const dimColor = (d: Dimension) => `var(--dim-${d})`;

/** Warna catatan jawaban per pemain (sampai 8). */
const PLAYER_COLORS = ['vision', 'emotional', 'commitment', 'family', 'career', 'communication', 'spiritual', 'lifestyle'];
export const playerColor = (i: number) => `var(--dim-${PLAYER_COLORS[i % PLAYER_COLORS.length]})`;

/** "Andi & Maria", "Andi, Maria & Budi", "Andi, Maria & 4 lainnya". */
export function formatNames(players: { name: string }[]): string {
  const n = players.map((p) => p.name);
  if (n.length <= 2) return n.join(' & ');
  if (n.length <= 4) return `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}`;
  return `${n.slice(0, 2).join(', ')} & ${n.length - 2} lainnya`;
}

export const LEVEL_INFO: Record<Level, { name: string; hint: string }> = {
  0: { name: 'Kenalan', hint: 'sangat ringan, untuk yang baru kenal' },
  1: { name: 'Kenal', hint: 'ringan, untuk pemanasan' },
  2: { name: 'Paham', hint: 'mulai lebih dalam' },
  3: { name: 'Selaras', hint: 'topik besar & pribadi' },
};

export const MATCH_INFO: Record<Match, { label: string; stamp: string }> = {
  same: { label: 'sama', stamp: 'Sama!' },
  close: { label: 'dekat', stamp: 'Dekat' },
  different: { label: 'beda', stamp: 'Beda — menarik!' },
  open: { label: 'cerita', stamp: 'Dua cerita' },
  skipped: { label: 'dilewati', stamp: 'Dilewati' },
};

/** Teks cap di layar ungkap; grup memakai kata yang pas untuk banyak orang. */
export function stampFor(match: Match, players: number): string {
  if (players <= 2) return MATCH_INFO[match].stamp;
  return { same: 'Kompak!', close: 'Hampir kompak', different: 'Beragam — menarik!', open: 'Banyak cerita', skipped: 'Dilewati' }[match];
}

/** Tebak Aku: cap ronde, dari sudut pandang tokoh. */
export function guessStamp(match: Match): string {
  return { same: 'Tepat semua!', close: 'Ada yang kena', different: 'Meleset — ceritakan!', open: 'Lain dari dugaan', skipped: 'Dilewati' }[match];
}

/** Tebak Aku: label kecil di tiap tebakan. */
export function guessLabel(g: Guess | undefined, target: Answer | undefined): string {
  if (g === 'exact') return 'Tepat';
  if (g === 'near') return 'Hampir';
  if (g === 'miss') return target?.kind === 'text' ? 'Lain dari dugaan' : 'Meleset';
  return 'Dilewati';
}

/** Kata Kita: nama kategori kata awal. */
export const KATA_CATEGORY_INFO: Record<string, { name: string; emoji: string }> = {
  makanan: { name: 'Makanan', emoji: '🍜' }, hewan: { name: 'Hewan', emoji: '🐒' }, benda: { name: 'Benda', emoji: '☂️' },
  tempat: { name: 'Tempat', emoji: '🏝️' }, alam: { name: 'Alam', emoji: '🌧️' }, aktivitas: { name: 'Aktivitas', emoji: '🚲' },
  profesi: { name: 'Profesi', emoji: '👩‍⚕️' }, bebas: { name: 'Bebas', emoji: '🎲' },
};

/** Nama paket untuk keterangan: dimensi, atau "Kata Kita · Makanan". `short` meringkas banyak dimensi jadi "Campur". */
export function packLabel(config: { dimensions: Dimension[]; kata?: { category: string } }, short = false): string {
  if (config.kata) return `Kata Kita · ${KATA_CATEGORY_INFO[config.kata.category]?.name ?? 'Bebas'}`;
  if (short && config.dimensions.length > 3) return 'Campur';
  return config.dimensions.map((d) => DIMENSION_INFO[d].name).join(', ');
}

/** "Kenal", atau kosong untuk Pemanasan yang tidak punya level. */
export function levelLabel(config: { dimensions: Dimension[]; levels: Level[] }): string {
  return config.dimensions.includes('icebreaker') ? '' : config.levels.map((l) => LEVEL_INFO[l].name).join(', ');
}

/** Teks jawaban untuk ditampilkan. */
export function answerText(q: Question | undefined, a: Answer | undefined): string {
  if (!a) return '—';
  switch (a.kind) {
    case 'skipped': return 'Dilewati';
    case 'text': return `“${a.text}”`;
    case 'option': return q?.options?.[a.index] ?? '—';
    case 'scale': {
      const s = q?.scale;
      return s ? `${a.value} dari 5 (${s.minLabel} → ${s.maxLabel})` : String(a.value);
    }
  }
}
