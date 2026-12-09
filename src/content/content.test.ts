import { describe, expect, it } from 'vitest';
import { DimensionFileSchema, QuestionSchema } from './schema';

// Semua file konten <dimensi>.json divalidasi otomatis.
const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true });

describe('file konten', () => {
  it('minimal ada satu file dimensi', () => {
    expect(Object.keys(files).length).toBeGreaterThan(0);
  });

  for (const [path, mod] of Object.entries(files)) {
    it(`${path} lolos skema`, () => {
      const result = DimensionFileSchema.safeParse(mod.default);
      expect(result.success ? [] : result.error.issues.map((i) => i.message)).toEqual([]);
    });

    it(`${path} nama file sama dengan dimensinya`, () => {
      const dim = path.replace('./', '').replace('.json', '');
      for (const q of mod.default as { dimension: string }[]) expect(q.dimension).toBe(dim);
    });
  }
});

describe('aturan skema', () => {
  const base = { id: 'com-1-99', dimension: 'communication', level: 1, prompt: 'Tanya?', followUp: 'Bahas.' };

  it('menolak wyr dengan 3 opsi', () => {
    expect(QuestionSchema.safeParse({ ...base, type: 'wyr', options: ['a', 'b', 'c'] }).success).toBe(false);
  });
  it('menolak scale tanpa label', () => {
    expect(QuestionSchema.safeParse({ ...base, type: 'scale' }).success).toBe(false);
  });
  it('menolak awalan id yang salah', () => {
    expect(QuestionSchema.safeParse({ ...base, id: 'fin-1-01', type: 'open' }).success).toBe(false);
  });
  it('menolak level id yang berbeda', () => {
    expect(QuestionSchema.safeParse({ ...base, id: 'com-2-01', type: 'open' }).success).toBe(false);
  });
  it('menerima pertanyaan terbuka yang valid', () => {
    expect(QuestionSchema.safeParse({ ...base, type: 'open' }).success).toBe(true);
  });
});
