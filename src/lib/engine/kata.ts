import words from '../../content/words/words.json';
import { MAX_WORD_LENGTH, MAX_WORD_PARTS, WORD_CATEGORIES, type WordCategory } from '../../content/words/wordSchema';
import { createSession } from './engine';
import { shuffle } from './pack';
import type { Answer, KataConfig, KataRound, KataTurn, Player, Round, Session } from './types';

/**
 * Kata Kita: dua pemain mencari kata yang sama lewat asosiasi.
 * Aturan "bertemu di tengah": setelah putaran yang beda, keduanya melihat kedua kata itu
 * dan mencari satu kata penghubung. Poin bersama; bukan ukuran kecocokan.
 */

const WORDS = words as Record<WordCategory, string[]>;
export const KATA_CATEGORIES = WORD_CATEGORIES;

/** Huruf kapital diabaikan, spasi di tepi dibuang, spasi ganda dirapikan. Tidak ada pencocokan "mirip". */
export const normalizeWord = (w: string) => w.trim().toLowerCase().replace(/\s+/g, ' ');

export function validWord(w: string): boolean {
  const n = normalizeWord(w);
  return n.length > 0 && n.length <= MAX_WORD_LENGTH && n.split(' ').length <= MAX_WORD_PARTS;
}

export function pointsFor(turn: number): number {
  if (turn <= 1) return 100;
  if (turn === 2) return 80;
  if (turn === 3) return 60;
  if (turn <= 5) return 40;
  return 20;
}

/** Semua kata yang sudah muncul di rantai kata ini (kata awal + putaran yang sudah dibuka). */
export function chainWords(k: KataRound): Set<string> {
  const set = new Set([normalizeWord(k.start)]);
  for (const t of k.turns) for (const w of Object.values(t)) if (w) set.add(normalizeWord(w));
  return set;
}

export const isRepeated = (s: Session, qIndex: number, w: string) => {
  const k = s.rounds[qIndex]?.kata;
  return !!k && chainWords(k).has(normalizeWord(w));
};

/** Kata awal untuk satu sesi, mendahulukan yang belum pernah dimainkan di perangkat ini. */
export function pickWords(category: string, count: number, seen: ReadonlySet<string>, rng: () => number = Math.random): string[] {
  const pool = category in WORDS ? WORDS[category as WordCategory] : Object.values(WORDS).flat();
  const shuffled = shuffle(pool, rng);
  return [...shuffled.filter((w) => !seen.has(w)), ...shuffled.filter((w) => seen.has(w))].slice(0, count);
}

export function createKataSession(init: {
  id: string;
  mode: Session['mode'];
  roomCode?: string;
  players: Player[];
  words: string[];
  kata: KataConfig;
  at: string;
}): Session {
  const s = createSession({
    id: init.id,
    mode: init.mode,
    roomCode: init.roomCode,
    players: init.players,
    config: { dimensions: [], levels: [], count: init.words.length, kata: init.kata },
    questionIds: init.words,
    at: init.at,
  });
  return {
    ...s,
    game: 'kata',
    rounds: s.rounds.map((r, i) => ({ ...r, kata: { start: init.words[i], turns: [], giveUpBy: [] } })),
  };
}

/** Jawaban yang boleh dikunci: teks valid yang belum ada di rantai, atau dilewati (waktu habis). */
export function acceptsAnswer(s: Session, a: Answer): boolean {
  if (a.kind === 'skipped') return true;
  return a.kind === 'text' && validWord(a.text) && !isRepeated(s, s.qIndex, a.text);
}

/** Semua sudah mengunci: catat putaran, lalu nyambung / gagal (batas putaran) / lanjut. */
export function resolveKata(s: Session, round: Round): Round {
  const k = round.kata!;
  const turn: KataTurn = {};
  for (const p of s.players) {
    const a = round.answers[p.id];
    turn[p.id] = a?.kind === 'text' ? normalizeWord(a.text) : null;
  }
  const turns = [...k.turns, turn];
  const given = Object.values(turn);
  const matched = given.every((w) => w !== null && w === given[0]);
  const max = s.config.kata?.maxTurns ?? 0;
  if (matched) {
    return { ...round, match: 'same', kata: { ...k, turns, matchedAt: turns.length, points: pointsFor(turns.length) } };
  }
  if (max > 0 && turns.length >= max) return { ...round, match: 'different', kata: { ...k, turns, points: 0 } };
  return { ...round, kata: { ...k, turns } };
}

/** Semua menyerah: kata ditutup tanpa poin; jawaban putaran ini dibuang. */
export function giveUp(round: Round): Round {
  return { ...round, answers: {}, match: 'skipped', kata: { ...round.kata!, points: 0, gaveUp: true } };
}

/** Setelah Lanjut pada putaran yang belum menutup kata: putaran baru di kata yang sama. */
export function newTurn(round: Round): Round {
  return { ...round, answers: {}, nextBy: [], kata: { ...round.kata!, giveUpBy: [] } };
}

export function summarizeKata(s: Session) {
  const chains = s.rounds
    .map((r) => r.kata!)
    .filter((k) => k && (k.turns.length > 0 || k.gaveUp));
  return {
    total: chains.reduce((sum, k) => sum + (k.points ?? 0), 0),
    matched: chains.filter((k) => k.matchedAt).length,
    played: chains.length,
    chains,
  };
}
