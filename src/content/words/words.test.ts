import { describe, expect, it } from 'vitest';
import words from './words.json';
import { WORD_CATEGORIES, WORDS_PER_CATEGORY, WordsFileSchema } from './wordSchema';

describe('kata awal Kata Kita', () => {
  it('lolos skema', () => {
    const r = WordsFileSchema.safeParse(words);
    expect(r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)).toEqual([]);
  });
  it(`${WORD_CATEGORIES.length} kategori × ${WORDS_PER_CATEGORY} kata`, () => {
    expect(Object.values(words).flat()).toHaveLength(WORD_CATEGORIES.length * WORDS_PER_CATEGORY);
  });
  it('menolak kata ganda antarkategori', () => {
    const bad = { ...words, hewan: ['nasi', ...words.hewan.slice(1)] };
    expect(WordsFileSchema.safeParse(bad).success).toBe(false);
  });
  it('menolak huruf kapital, spasi ganda, dan frasa panjang', () => {
    for (const w of ['Nasi', 'es  teh', ' nasi', 'satu dua tiga empat']) {
      expect(WordsFileSchema.safeParse({ ...words, makanan: [w, ...words.makanan.slice(1)] }).success).toBe(false);
    }
  });
});
