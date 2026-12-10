import { describe, expect, it } from 'vitest';
import { reduce } from './engine';
import { createKataSession, isRepeated, normalizeWord, pickWords, pointsFor, summarizeKata, validWord } from './kata';
import type { Answer, GameEvent, Session } from './types';

const A = 'andi', M = 'maria', AT = '2026-12-10T20:00:00Z';
const lookup = () => undefined;
const word = (text: string): Answer => ({ kind: 'text', text });
const lock = (qIndex: number, playerId: string, answer: Answer): GameEvent => ({ type: 'lock', qIndex, playerId, answer });
const next = (qIndex: number, playerId: string): GameEvent => ({ type: 'next', qIndex, playerId, at: AT });
const run = (s: Session, ...events: GameEvent[]) => events.reduce((acc, e) => reduce(acc, e, lookup), s);
/** Satu putaran penuh: dua jawaban, lalu keduanya menekan Lanjut. */
const turn = (q: number, a: string, m: string) => [lock(q, A, word(a)), lock(q, M, word(m)), next(q, A), next(q, M)];

function start(words = ['nasi', 'hujan'], maxTurns = 5): Session {
  return createKataSession({
    id: 'k1', mode: 'local',
    players: [{ id: A, name: 'Andi' }, { id: M, name: 'Maria' }],
    words, kata: { category: 'bebas', maxTurns, timer: 0 }, at: AT,
  });
}

describe('kata: fungsi dasar', () => {
  it('normalizeWord: huruf kapital dan spasi', () => {
    expect(normalizeWord('  Padi ')).toBe('padi');
    expect(normalizeWord('Es   Teh')).toBe('es teh');
    expect(normalizeWord('Padinya')).not.toBe(normalizeWord('Padi'));
  });
  it('validWord: kosong, terlalu panjang, terlalu banyak kata', () => {
    expect(validWord('padi')).toBe(true);
    expect(validWord('   ')).toBe(false);
    expect(validWord('a'.repeat(31))).toBe(false);
    expect(validWord('satu dua tiga empat')).toBe(false);
  });
  it('pointsFor: 100/80/60/40/40/20', () => {
    expect([1, 2, 3, 4, 5, 6, 9].map(pointsFor)).toEqual([100, 80, 60, 40, 40, 20, 20]);
  });
  it('isRepeated: kata awal dan kata putaran sebelumnya', () => {
    const s = run(start(), lock(0, A, word('makanan')), lock(0, M, word('beras')));
    expect(isRepeated(s, 0, 'NASI')).toBe(true);
    expect(isRepeated(s, 0, ' Beras ')).toBe(true);
    expect(isRepeated(s, 0, 'dapur')).toBe(false);
  });
  it('pickWords: kategori, jumlah, dahulukan yang belum dimainkan', () => {
    const ids = pickWords('hewan', 5, new Set(['kucing']), () => 0);
    expect(ids).toHaveLength(5);
    expect(ids).not.toContain('kucing');
    expect(new Set(pickWords('bebas', 10, new Set())).size).toBe(10);
  });
});

describe('kata: alur', () => {
  it('nyambung di putaran 1: 100 poin, lanjut ke kata berikutnya', () => {
    let s = run(start(), lock(0, A, word('Beras')), lock(0, M, word(' beras')));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBe('same');
    expect(s.rounds[0].kata).toMatchObject({ points: 100, matchedAt: 1 });
    s = run(s, next(0, A), next(0, M));
    expect([s.qIndex, s.phase]).toEqual([1, 'answering']);
  });

  it('bertemu di tengah: beda → putaran baru di kata yang sama', () => {
    let s = run(start(), lock(0, A, word('makanan')), lock(0, M, word('beras')));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBeUndefined();
    s = run(s, next(0, A), next(0, M));
    expect([s.qIndex, s.phase]).toEqual([0, 'answering']);
    expect(s.rounds[0].answers).toEqual({});
    expect(s.rounds[0].kata!.turns).toEqual([{ [A]: 'makanan', [M]: 'beras' }]);
    s = run(s, ...turn(0, 'dapur', 'sawah'), lock(0, A, word('petani')), lock(0, M, word('Petani')));
    expect(s.rounds[0].kata).toMatchObject({ matchedAt: 3, points: 60 });
  });

  it('menolak kata yang sudah muncul di rantai', () => {
    let s = run(start(), lock(0, A, word('nasi')));
    expect(s.rounds[0].answers[A]).toBeUndefined();
    s = run(s, ...turn(0, 'makanan', 'beras'), lock(0, A, word('Beras')));
    expect(s.rounds[0].answers[A]).toBeUndefined();
  });

  it('kunci = final: unlock diabaikan', () => {
    const s = run(start(), lock(0, A, word('beras')), { type: 'unlock', qIndex: 0, playerId: A });
    expect(s.rounds[0].answers[A]).toEqual(word('beras'));
  });

  it('batas putaran: tidak nyambung = 0 poin, kata ditutup', () => {
    let s = start(['nasi'], 2);
    s = run(s, ...turn(0, 'a', 'b'), lock(0, A, word('c')), lock(0, M, word('d')));
    expect(s.rounds[0].match).toBe('different');
    expect(s.rounds[0].kata!.points).toBe(0);
    s = run(s, next(0, A), next(0, M));
    expect(s.phase).toBe('done');
  });

  it('tanpa batas: putaran 7 masih jalan, nyambung = 20 poin', () => {
    let s = start(['nasi'], 0);
    for (let i = 0; i < 6; i++) s = run(s, ...turn(0, `a${'x'.repeat(i)}`, `b${'x'.repeat(i)}`));
    s = run(s, lock(0, A, word('sama')), lock(0, M, word('sama')));
    expect(s.rounds[0].kata).toMatchObject({ matchedAt: 7, points: 20 });
  });

  it('waktu habis = dilewati, tidak pernah nyambung', () => {
    const s = run(start(), lock(0, A, { kind: 'skipped' }), lock(0, M, { kind: 'skipped' }));
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBeUndefined();
    expect(s.rounds[0].kata!.turns[0]).toEqual({ [A]: null, [M]: null });
  });

  it('menyerah: harus semua pemain, lalu kata ditutup 0 poin', () => {
    let s = run(start(), lock(0, A, word('makanan')), { type: 'giveup', qIndex: 0, playerId: A });
    expect(s.phase).toBe('answering');
    s = run(s, { type: 'giveup', qIndex: 0, playerId: M });
    expect(s.phase).toBe('reveal');
    expect(s.rounds[0].match).toBe('skipped');
    expect(s.rounds[0].kata).toMatchObject({ points: 0, gaveUp: true });
    s = run(s, next(0, A), next(0, M));
    expect(s.qIndex).toBe(1);
  });

  it('ringkasan: total poin bersama dan rantai', () => {
    const s = run(start(), lock(0, A, word('beras')), lock(0, M, word('beras')), next(0, A), next(0, M), ...turn(1, 'payung', 'awan'), { type: 'end', at: AT });
    const k = summarizeKata(s);
    expect(k).toMatchObject({ total: 100, matched: 1, played: 2 });
    expect(k.chains[1]).toMatchObject({ start: 'hujan', turns: [{ [A]: 'payung', [M]: 'awan' }] });
    expect(k.chains[1].matchedAt).toBeUndefined();
  });
});
