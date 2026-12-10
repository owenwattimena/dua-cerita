import { getQuestion, QUESTIONS } from './content';
import { createSession, isGroup, reduce } from './engine/engine';
import { createKataSession, pickWords } from './engine/kata';
import { pickQuestions } from './engine/pack';
import type { GameEvent, GameKind, PackConfig, Session } from './engine/types';
import { newId, storage } from './storage';

/**
 * Sesi mode Satu HP. Di M4, mode Dua HP memakai reducer yang sama,
 * hanya event-nya lewat Supabase.
 */
export const game = $state<{ session: Session | null }>({ session: storage.loadActive() });

export function startLocal(names: string[], config: PackConfig, kind: GameKind = 'cerita') {
  storage.setLocalNames(names);
  if (kind === 'kata' && config.kata) {
    game.session = createKataSession({
      id: newId(),
      mode: 'local',
      players: names.map((name, i) => ({ id: `p${i + 1}`, name })),
      words: pickWords(config.kata.category, config.count, storage.seen()),
      kata: config.kata,
      at: new Date().toISOString(),
    });
    storage.saveActive(game.session);
    return;
  }
  const questionIds = pickQuestions(QUESTIONS, config, storage.seen(), Math.random, {
    group: isGroup(names.length),
    guess: kind === 'tebak',
  });
  storage.setLocalNames(names);
  game.session = createSession({
    id: newId(),
    mode: 'local',
    game: kind,
    players: names.map((name, i) => ({ id: `p${i + 1}`, name })),
    config: { ...config, count: questionIds.length },
    questionIds,
    at: new Date().toISOString(),
  });
  storage.saveActive(game.session);
}

export function dispatch(e: GameEvent) {
  if (!game.session) return;
  const before = game.session;
  game.session = reduce(before, e, getQuestion);
  if (game.session.phase === 'done' && before.phase !== 'done') {
    // Tandai yang sudah diungkap supaya sesi berikutnya dapat pertanyaan baru.
    storage.markSeen(game.session.questionIds.filter((_, i) => game.session!.rounds[i].match));
  }
  storage.saveActive(game.session);
}

/** Selesai melihat ringkasan: lepaskan sesi aktif. Simpan ke riwayat hanya bila pemain memilih. */
export function closeSession(saveToHistory: boolean) {
  if (game.session && saveToHistory) storage.addHistory($state.snapshot(game.session) as Session);
  storage.clearActive();
  game.session = null;
}
