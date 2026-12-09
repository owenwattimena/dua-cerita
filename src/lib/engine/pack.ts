import type { PackConfig, Question } from './types';

/**
 * Memilih pertanyaan untuk satu paket: acak dari dimensi & level terpilih,
 * mendahulukan yang belum pernah dimainkan di perangkat ini.
 */
export function pickQuestions(
  pool: Question[],
  config: PackConfig,
  seen: ReadonlySet<string>,
  rng: () => number = Math.random,
  opts: { group?: boolean; guess?: boolean } = {},
): string[] {
  const eligible = pool.filter(
    (q) =>
      config.dimensions.includes(q.dimension) &&
      config.levels.includes(q.level) &&
      // Mode grup: tanpa Keintiman dan tanpa pertanyaan khusus pasangan.
      !(opts.group && (q.pairOnly || q.dimension === 'intimacy')) &&
      // Tebak Aku: jawaban teks bebas tidak bisa ditebak.
      !(opts.guess && q.type === 'open'),
  );
  const shuffled = shuffle(eligible, rng);
  const fresh = shuffled.filter((q) => !seen.has(q.id));
  const old = shuffled.filter((q) => seen.has(q.id));
  return [...fresh, ...old].slice(0, config.count).map((q) => q.id);
}

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
