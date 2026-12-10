import type { Dimension, Level, Question } from '../../content/schema';

export type { Dimension, Level, Question };

export type Answer =
  | { kind: 'option'; index: number }
  | { kind: 'scale'; value: number }
  | { kind: 'text'; text: string }
  | { kind: 'skipped' };

export type Match = 'same' | 'close' | 'different' | 'open' | 'skipped';

/** Penilaian tebakan di mode Tebak Aku. `none` = tokoh atau penebak melewati. */
export type Guess = 'exact' | 'near' | 'miss' | 'none';

/** `cerita` = semua menjawab lalu dibandingkan; `tebak` = Tebak Aku. */
export type GameKind = 'cerita' | 'tebak' | 'kata';

export interface Player {
  id: string;
  name: string;
}

export interface Round {
  /** key: playerId */
  answers: Record<string, Answer>;
  starredBy: string[];
  /** pemain yang sudah menekan "Lanjut" */
  nextBy: string[];
  /** terisi saat kedua jawaban terkunci (fase ungkap) */
  match?: Match;
  /** Tebak Aku: pemain yang menjawab tentang dirinya. */
  target?: string;
  /** Tebak Aku: penilaian tiap penebak, terisi saat diungkap. key: playerId */
  guesses?: Record<string, Guess>;
  /** Kata Kita: satu kata awal dan putaran-putarannya. */
  kata?: KataRound;
}

/** Kata Kita: jawaban satu putaran per pemain; null = waktu habis. */
export type KataTurn = Record<string, string | null>;

export interface KataRound {
  start: string;
  turns: KataTurn[];
  /** Pemain yang menekan Menyerah di putaran ini. */
  giveUpBy: string[];
  /** Terisi saat kata ditutup. */
  points?: number;
  matchedAt?: number;
  gaveUp?: boolean;
}

export interface KataConfig {
  /** 'bebas' = acak dari semua kategori. */
  category: string;
  /** 0 = tanpa batas. */
  maxTurns: number;
  /** detik per putaran; 0 = mati. */
  timer: number;
}

export interface PackConfig {
  dimensions: Dimension[];
  levels: Level[];
  count: number;
  /** Hanya mode Kata Kita. */
  kata?: KataConfig;
}

export interface Session {
  id: string;
  mode: 'local' | 'realtime';
  /** Tidak ada = 'cerita' (riwayat lama tetap terbaca). */
  game?: GameKind;
  roomCode?: string;
  /** 2–8 pemain; 3+ = mode grup. */
  players: Player[];
  config: PackConfig;
  questionIds: string[];
  rounds: Round[];
  qIndex: number;
  phase: 'answering' | 'reveal' | 'done';
  startedAt: string;
  endedAt?: string;
}

/** Event yang sama dipakai mode Satu HP (lokal) dan Dua HP (realtime, M4). */
export type GameEvent =
  | { type: 'lock'; qIndex: number; playerId: string; answer: Answer }
  | { type: 'unlock'; qIndex: number; playerId: string }
  | { type: 'star'; qIndex: number; playerId: string; starred: boolean }
  | { type: 'next'; qIndex: number; playerId: string; at: string }
  | { type: 'end'; at: string }
  /** Kata Kita: menyerah untuk kata ini (berlaku bila semua pemain menekannya). */
  | { type: 'giveup'; qIndex: number; playerId: string }
  /** Mode Dua HP: lanjut tanpa pemain yang keluar dan tidak kembali. */
  | { type: 'remove'; playerId: string; at: string };

export type QuestionLookup = (id: string) => Question | undefined;
