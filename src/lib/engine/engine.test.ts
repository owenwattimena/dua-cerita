import { describe, expect, it } from 'vitest';
import { compare, createSession, judgeGuess, reduce, summarize, summarizeGuesses } from './engine';
import { pickQuestions } from './pack';
import type { Answer, GameEvent, Question, Session } from './types';

const q = (id: string, type: Question['type'], extra: Partial<Question> = {}): Question => ({
  id, dimension: 'communication', level: 1, type, prompt: 'P?', followUp: 'F', ...extra,
});
const Q: Record<string, Question> = {
  'com-1-01': q('com-1-01', 'wyr', { options: ['a', 'b'] }),
  'com-1-02': q('com-1-02', 'scale', { scale: { min: 1, max: 5, minLabel: 'x', maxLabel: 'y' } }),
  'com-1-03': q('com-1-03', 'open'),
};
const lookup = (id: string) => Q[id];
const A = 'andi', M = 'maria', AT = '2026-12-09T20:00:00Z';

const opt = (index: number): Answer => ({ kind: 'option', index });
const skip: Answer = { kind: 'skipped' };

function start(ids = Object.keys(Q)): Session {
  return createSession({
    id: 's1', mode: 'local',
    players: [{ id: A, name: 'Andi' }, { id: M, name: 'Maria' }],
    config: { dimensions: ['communication'], levels: [1], count: ids.length },
    questionIds: ids, at: AT,
  });
}
const run = (s: Session, ...events: GameEvent[]) => events.reduce((acc, e) => reduce(acc, e, lookup), s);
const lock = (qIndex: number, playerId: string, answer: Answer): GameEvent => ({ type: 'lock', qIndex, playerId, answer });
const next = (qIndex: number, playerId: string): GameEvent => ({ type: 'next', qIndex, playerId, at: AT });

describe('compare', () => {
  it('opsi sama / beda', () => {
    expect(compare(Q['com-1-01'], [opt(0), opt(0)])).toBe('same');
    expect(compare(Q['com-1-01'], [opt(0), opt(1)])).toBe('different');
  });
  it('skala: selisih 0 sama, 1 dekat, ≥2 beda', () => {
    const s = (value: number): Answer => ({ kind: 'scale', value });
    expect(compare(Q['com-1-02'], [s(3), s(3)])).toBe('same');
    expect(compare(Q['com-1-02'], [s(3), s(4)])).toBe('close');
    expect(compare(Q['com-1-02'], [s(1), s(3)])).toBe('different');
  });
  it('dilewati menang atas segalanya', () => {
    expect(compare(Q['com-1-01'], [skip, opt(0)])).toBe('skipped');
  });
  it('teks (termasuk skenario campuran opsi + teks) jadi open', () => {
    expect(compare(Q['com-1-01'], [{ kind: 'text', text: 'x' }, opt(0)])).toBe('open');
  });

  describe('grup (3+ pemain)', () => {
    const c = (...a: Answer[]) => compare(Q['com-1-01'], a);
    const sv = (value: number): Answer => ({ kind: 'scale', value });
    it('semua sama = same', () => expect(c(opt(1), opt(1), opt(1), opt(1))).toBe('same'));
    it('mayoritas sama = close', () => expect(c(opt(1), opt(1), opt(1), opt(0))).toBe('close'));
    it('separuh-separuh bukan mayoritas = different', () => expect(c(opt(1), opt(1), opt(0), opt(0))).toBe('different'));
    it('beragam = different', () => expect(c(opt(0), opt(1), opt(2))).toBe('different'));
    it('yang melewati tidak membatalkan perbandingan', () => expect(c(opt(1), opt(1), skip)).toBe('same'));
    it('hanya satu yang menjawab = skipped', () => expect(c(opt(1), skip, skip)).toBe('skipped'));
    it('skala dalam rentang 1 = close', () => expect(compare(Q['com-1-02'], [sv(3), sv(4), sv(3)])).toBe('close'));
  });
});

describe('reduce', () => {
  it('jawaban tersembunyi sampai keduanya mengunci', () => {
    let s = run(start(), lock(0, A, opt(0)));
    expect(s.phase).toBe('answering');
    expect(s.rounds[0].match).toBeUndefined();
    s = run(s, lock(0, M, opt(1)));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBe('different');
  });

  it('idempoten: lock ganda tidak mengubah jawaban', () => {
    const s1 = run(start(), lock(0, A, opt(0)));
    const s2 = run(s1, lock(0, A, opt(1)));
    expect(s2).toEqual(s1);
  });

  it('urutan event tidak mengubah hasil', () => {
    const a = run(start(), lock(0, A, opt(0)), lock(0, M, opt(0)));
    const b = run(start(), lock(0, M, opt(0)), lock(0, A, opt(0)));
    expect(a.rounds[0].match).toBe(b.rounds[0].match);
    expect(a.phase).toBe(b.phase);
  });

  it('mengabaikan event untuk pertanyaan lain atau pemain asing', () => {
    const s = start();
    expect(run(s, lock(1, A, opt(0)))).toEqual(s);
    expect(run(s, lock(0, 'orang-lain', opt(0)))).toEqual(s);
  });

  it('unlock membolehkan ubah jawaban sebelum diungkap', () => {
    const s = run(start(), lock(0, A, opt(0)), { type: 'unlock', qIndex: 0, playerId: A }, lock(0, A, opt(1)));
    expect(s.rounds[0].answers[A]).toEqual(opt(1));
  });

  it('lanjut hanya setelah kedua pemain menekan Lanjut', () => {
    let s = run(start(), lock(0, A, opt(0)), lock(0, M, opt(0)), next(0, A));
    expect(s.qIndex).toBe(0);
    s = run(s, next(0, A), next(0, M));
    expect(s.qIndex).toBe(1);
    expect(s.phase).toBe('answering');
  });

  it('selesai setelah pertanyaan terakhir', () => {
    const s = run(start(['com-1-03']), lock(0, A, skip), lock(0, M, { kind: 'text', text: 'hai' }), next(0, A), next(0, M));
    expect(s.phase).toBe('done');
    expect(s.endedAt).toBe(AT);
    expect(s.rounds[0].match).toBe('skipped');
  });

  it('bintang bisa dipasang dan dilepas setelah diungkap', () => {
    let s = run(start(), { type: 'star', qIndex: 0, playerId: A, starred: true });
    expect(s.rounds[0].starredBy).toEqual([]); // belum diungkap
    s = run(s, lock(0, A, opt(0)), lock(0, M, opt(0)), { type: 'star', qIndex: 0, playerId: A, starred: true });
    expect(s.rounds[0].starredBy).toEqual([A]);
    s = run(s, { type: 'star', qIndex: 0, playerId: A, starred: false });
    expect(s.rounds[0].starredBy).toEqual([]);
  });

  it('end mengakhiri sesi kapan saja', () => {
    const s = run(start(), { type: 'end', at: AT });
    expect(s.phase).toBe('done');
  });
});

describe('summarize', () => {
  it('menghitung dari ronde yang diungkap saja, topik = beda + bintang', () => {
    const s = run(
      start(),
      lock(0, A, opt(0)), lock(0, M, opt(1)), next(0, A), next(0, M),
      lock(1, A, { kind: 'scale', value: 2 }), lock(1, M, { kind: 'scale', value: 2 }),
      { type: 'star', qIndex: 1, playerId: M, starred: true },
      { type: 'end', at: AT },
    );
    const sum = summarize(s);
    expect(sum.answered).toBe(2);
    expect(sum.counts).toMatchObject({ same: 1, different: 1 });
    expect(sum.topics.map((t) => t.qIndex)).toEqual([1, 0]); // berbintang dulu
  });
});

describe('pickQuestions', () => {
  const pool = Array.from({ length: 10 }, (_, i) => q(`com-1-${String(i).padStart(2, '0')}`, 'open'));
  const cfg = { dimensions: ['communication' as const], levels: [1 as const], count: 4 };

  it('mengambil sejumlah count tanpa duplikat', () => {
    const ids = pickQuestions(pool, cfg, new Set());
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });
  it('mendahulukan yang belum pernah dimainkan', () => {
    const seen = new Set(pool.slice(0, 7).map((x) => x.id));
    const ids = pickQuestions(pool, { ...cfg, count: 3 }, seen);
    expect(ids.every((id) => !seen.has(id))).toBe(true);
  });
  it('mode grup membuang pertanyaan pairOnly dan Keintiman', () => {
    const mixed = [
      q('com-1-01', 'open'),
      q('com-1-02', 'open', { pairOnly: true }),
      q('int-1-01', 'open', { dimension: 'intimacy' }),
    ];
    const conf = { dimensions: ['communication' as const, 'intimacy' as const], levels: [1 as const], count: 10 };
    expect(pickQuestions(mixed, conf, new Set(), Math.random, { group: true })).toEqual(['com-1-01']);
    expect(pickQuestions(mixed, conf, new Set()).length).toBe(3);
  });
  it('menyaring level (termasuk Level 0)', () => {
    expect(pickQuestions(pool, { ...cfg, levels: [0] }, new Set())).toEqual([]);
    expect(pickQuestions(pool, { ...cfg, levels: [2] }, new Set())).toEqual([]);
  });
});

describe('reduce dengan 4 pemain', () => {
  const four = () =>
    createSession({
      id: 'g', mode: 'local',
      players: ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })),
      config: { dimensions: ['communication'], levels: [1], count: 1 },
      questionIds: ['com-1-01'], at: AT,
    });
  it('diungkap hanya setelah semua mengunci, selesai setelah semua lanjut', () => {
    let s = run(four(), lock(0, 'a', opt(0)), lock(0, 'b', opt(0)), lock(0, 'c', opt(0)));
    expect(s.phase).toBe('answering');
    s = run(s, lock(0, 'd', opt(1)));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBe('close');
    s = run(s, next(0, 'a'), next(0, 'b'), next(0, 'c'));
    expect(s.phase).toBe('reveal');
    s = run(s, next(0, 'd'));
    expect(s.phase).toBe('done');
  });
});

describe('remove (lanjut tanpa pemain)', () => {
  const three = () =>
    createSession({
      id: 'g', mode: 'realtime',
      players: ['a', 'b', 'c'].map((id) => ({ id, name: id })),
      config: { dimensions: ['communication'], levels: [1], count: 2 },
      questionIds: ['com-1-01', 'com-1-03'], at: AT,
    });
  it('mengungkap kalau sisa pemain sudah mengunci semua', () => {
    let s = run(three(), lock(0, 'a', opt(0)), lock(0, 'b', opt(0)));
    s = run(s, { type: 'remove', playerId: 'c', at: AT });
    expect(s.players.map((p) => p.id)).toEqual(['a', 'b']);
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBe('same');
  });
  it('maju kalau sisa pemain sudah menekan Lanjut', () => {
    let s = run(three(), lock(0, 'a', opt(0)), lock(0, 'b', opt(0)), lock(0, 'c', opt(0)), next(0, 'a'), next(0, 'b'));
    s = run(s, { type: 'remove', playerId: 'c', at: AT });
    expect(s.qIndex).toBe(1);
  });
  it('selesai kalau tinggal satu pemain', () => {
    const s = run(three(), { type: 'remove', playerId: 'c', at: AT }, { type: 'remove', playerId: 'b', at: AT });
    expect(s.phase).toBe('done');
  });
});

describe('Tebak Aku', () => {
  const B = 'budi';
  const scale = (value: number): Answer => ({ kind: 'scale', value });
  function startTebak(ids = ['com-1-01', 'com-1-02', 'com-1-01'], three = false): Session {
    return createSession({
      id: 't1', mode: 'local', game: 'tebak',
      players: [{ id: A, name: 'Andi' }, { id: M, name: 'Maria' }, ...(three ? [{ id: B, name: 'Budi' }] : [])],
      config: { dimensions: ['communication'], levels: [1], count: ids.length },
      questionIds: ids, at: AT,
    });
  }

  it('judgeGuess: opsi, skala, dilewati, teks', () => {
    const w = Q['com-1-01'], sc = Q['com-1-02'];
    expect(judgeGuess(w, opt(1), opt(1))).toBe('exact');
    expect(judgeGuess(w, opt(1), opt(0))).toBe('miss');
    expect(judgeGuess(sc, scale(3), scale(3))).toBe('exact');
    expect(judgeGuess(sc, scale(3), scale(2))).toBe('near');
    expect(judgeGuess(sc, scale(3), scale(5))).toBe('miss');
    expect(judgeGuess(w, skip, opt(0))).toBe('none');
    expect(judgeGuess(w, opt(0), skip)).toBe('none');
    expect(judgeGuess(w, { kind: 'text', text: 'lain' }, opt(0))).toBe('miss');
  });

  it('tokoh bergilir urut pemain', () => {
    const s = startTebak(['com-1-01', 'com-1-02', 'com-1-01'], true);
    expect(s.rounds.map((r) => r.target)).toEqual([A, M, B]);
    expect(start().game ?? 'cerita').toBe('cerita');
  });

  it('ungkap setelah semua mengunci, dengan penilaian per penebak', () => {
    let s = run(startTebak(undefined, true), lock(0, A, opt(1)), lock(0, M, opt(1)));
    expect(s.phase).toBe('answering');
    s = run(s, lock(0, B, opt(0)));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].guesses).toEqual({ [M]: 'exact', [B]: 'miss' });
    expect(s.rounds[0].match).toBe('close');
  });

  it('semua tepat = same, semua meleset = different, tokoh lewati = skipped', () => {
    expect(run(startTebak(), lock(0, A, opt(0)), lock(0, M, opt(0))).rounds[0].match).toBe('same');
    expect(run(startTebak(), lock(0, A, opt(0)), lock(0, M, opt(1))).rounds[0].match).toBe('different');
    const sk = run(startTebak(), lock(0, A, skip), lock(0, M, opt(1))).rounds[0];
    expect(sk.match).toBe('skipped');
    expect(sk.guesses).toEqual({ [M]: 'none' });
  });

  it('tokoh dikeluarkan: pertanyaannya dilewati, tokoh berikutnya dibagi ulang', () => {
    let s = run(startTebak(['com-1-01', 'com-1-01', 'com-1-01', 'com-1-01'], true), lock(0, M, opt(0)));
    s = reduce(s, { type: 'remove', playerId: A, at: AT }, lookup);
    expect(s.qIndex).toBe(1);
    expect(s.phase).toBe('answering');
    expect(s.rounds[0].match).toBe('skipped');
    expect(s.rounds.slice(1).map((r) => r.target)).toEqual([M, B, M]);
  });

  it('penebak dikeluarkan: ronde tetap jalan', () => {
    let s = run(startTebak(undefined, true), lock(0, A, opt(0)), lock(0, M, opt(0)));
    s = reduce(s, { type: 'remove', playerId: B, at: AT }, lookup);
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].guesses).toEqual({ [M]: 'exact' });
  });

  it('ringkasan tebakan: total dan paling mengejutkan', () => {
    const s = run(
      startTebak(['com-1-01', 'com-1-02'], true),
      lock(0, A, opt(0)), lock(0, M, opt(0)), lock(0, B, opt(0)),
      next(0, A), next(0, M), next(0, B),
      lock(1, M, scale(1)), lock(1, A, scale(5)), lock(1, B, scale(4)),
    );
    const g = summarizeGuesses(s);
    expect(g).toMatchObject({ exact: 2, near: 0, miss: 2 });
    expect(g.surprises.map((x) => x.qIndex)).toEqual([1]);
  });

  it('pickQuestions mode tebak: tanpa pertanyaan open', () => {
    const ids = pickQuestions(Object.values(Q), { dimensions: ['communication'], levels: [1], count: 10 }, new Set(), Math.random, { guess: true });
    expect(ids).not.toContain('com-1-03');
    expect(ids).toHaveLength(2);
  });
});
