import { z } from 'zod';

import { MAX_WORD_LENGTH, MAX_WORD_PARTS, WORD_CATEGORIES, WORDS_PER_CATEGORY, type WordCategory } from './wordRules';

export { MAX_WORD_LENGTH, MAX_WORD_PARTS, WORD_CATEGORIES, WORDS_PER_CATEGORY, type WordCategory };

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
