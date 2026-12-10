import { z } from 'zod';

/** Kategori kata awal mode Kata Kita. "Bebas" = acak dari semua, bukan kategori tersendiri. */
export const WORD_CATEGORIES = ['makanan', 'hewan', 'benda', 'tempat', 'alam', 'aktivitas', 'profesi'] as const;
export type WordCategory = (typeof WORD_CATEGORIES)[number];

export const WORDS_PER_CATEGORY = 30;
/** Jawaban dan kata awal: satu kata atau frasa pendek. */
export const MAX_WORD_LENGTH = 30;
export const MAX_WORD_PARTS = 3;

/** Huruf kecil, boleh spasi tunggal dan tanda hubung (kura-kura), tanpa spasi di tepi. */
const StartWordSchema = z
  .string()
  .regex(/^[a-z]+(?:[- ][a-z]+)*$/, 'huruf kecil, spasi tunggal, atau tanda hubung saja')
  .max(MAX_WORD_LENGTH)
  .refine((w) => w.split(' ').length <= MAX_WORD_PARTS, `maksimal ${MAX_WORD_PARTS} kata`);

export const WordsFileSchema = z
  .object(Object.fromEntries(WORD_CATEGORIES.map((c) => [c, z.array(StartWordSchema).length(WORDS_PER_CATEGORY)])) as Record<
    WordCategory,
    z.ZodArray<typeof StartWordSchema>
  >)
  .strict()
  .superRefine((file, ctx) => {
    const seen = new Map<string, string>();
    for (const [cat, words] of Object.entries(file)) {
      for (const w of words) {
        const other = seen.get(w);
        if (other) ctx.addIssue({ code: 'custom', message: `kata ganda: "${w}" (${other} dan ${cat})` });
        seen.set(w, cat);
      }
    }
  });
