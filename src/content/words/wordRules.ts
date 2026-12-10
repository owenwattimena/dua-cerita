/** Aturan kata Kata Kita. Sengaja tanpa zod supaya tidak ikut ke bundel aplikasi (zod hanya untuk tes). */
export const WORD_CATEGORIES = ['makanan', 'hewan', 'benda', 'tempat', 'alam', 'aktivitas', 'profesi'] as const;
export type WordCategory = (typeof WORD_CATEGORIES)[number];

export const WORDS_PER_CATEGORY = 30;
/** Jawaban dan kata awal: satu kata atau frasa pendek. */
export const MAX_WORD_LENGTH = 30;
export const MAX_WORD_PARTS = 3;
