import { z } from 'zod';

/** 'icebreaker' = paket Pemanasan: lintas topik, hanya Level 1, tidak ikut "Campur". */
export const DIMENSIONS = [
  'icebreaker', 'emotional', 'financial', 'spiritual', 'communication', 'commitment',
  'family', 'vision', 'lifestyle', 'career', 'intimacy',
] as const;

/** Awalan id per dimensi, contoh "com-2-04". */
export const DIMENSION_PREFIX: Record<Dimension, string> = {
  icebreaker: 'ice', emotional: 'emo', financial: 'fin', spiritual: 'spi', communication: 'com',
  commitment: 'cmt', family: 'fam', vision: 'vis', lifestyle: 'lif',
  career: 'car', intimacy: 'int',
};

export const DimensionSchema = z.enum(DIMENSIONS);
/** 0 Kenalan (sangat ringan), 1 Kenal, 2 Paham, 3 Selaras */
export const LevelSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);
export const QuestionTypeSchema = z.enum(['wyr', 'choice', 'scale', 'scenario', 'open']);

const text = z.string().trim().min(1);

export const QuestionSchema = z
  .object({
    id: z.string().regex(/^[a-z]{3}-[0-3]-\d{2}$/),
    dimension: DimensionSchema,
    level: LevelSchema,
    type: QuestionTypeSchema,
    prompt: text,
    options: z.array(text).optional(),
    scale: z
      .object({ min: z.literal(1), max: z.literal(5), minLabel: text, maxLabel: text })
      .optional(),
    allowText: z.boolean().optional(),
    followUp: text,
    sensitive: z.boolean().optional(),
    /** Mengandaikan pemain adalah pasangan; tidak muncul di mode grup (3+ pemain). */
    pairOnly: z.boolean().optional(),
  })
  .strict()
  .superRefine((q, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message: `${q.id}: ${message}` });
    const n = q.options?.length ?? 0;

    const [prefix, level] = q.id.split('-');
    if (prefix !== DIMENSION_PREFIX[q.dimension]) issue(`awalan id harus "${DIMENSION_PREFIX[q.dimension]}"`);
    if (Number(level) !== q.level) issue('level di id tidak sama dengan field level');

    if (q.type === 'wyr' && n !== 2) issue('wyr harus punya tepat 2 opsi');
    if ((q.type === 'choice' || q.type === 'scenario') && (n < 3 || n > 5)) issue(`${q.type} harus punya 3–5 opsi`);
    if ((q.type === 'scale' || q.type === 'open') && n > 0) issue(`${q.type} tidak boleh punya opsi`);
    if ((q.type === 'scale') !== (q.scale !== undefined)) issue('field scale hanya (dan wajib) untuk tipe scale');
    if (q.allowText && q.type !== 'scenario') issue('allowText hanya untuk scenario');
    if (q.dimension === 'icebreaker' && q.level !== 1) issue('paket Pemanasan hanya Level 1');
    if (q.options && new Set(q.options).size !== n) issue('ada opsi ganda');
  });

export const DimensionFileSchema = z.array(QuestionSchema).superRefine((qs, ctx) => {
  const seen = new Set<string>();
  for (const q of qs) {
    if (seen.has(q.id)) ctx.addIssue({ code: 'custom', message: `id ganda: ${q.id}` });
    seen.add(q.id);
  }
  if (new Set(qs.map((q) => q.dimension)).size > 1) {
    ctx.addIssue({ code: 'custom', message: 'satu file hanya boleh berisi satu dimensi' });
  }
});

export type Dimension = z.infer<typeof DimensionSchema>;
export type Level = z.infer<typeof LevelSchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
export type Question = z.infer<typeof QuestionSchema>;
