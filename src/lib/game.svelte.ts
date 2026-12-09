import { getQuestion, QUESTIONS } from './content';
import { createSession, reduce } from './engine/engine';
import { pickQuestions } from './engine/pack';
import type { GameEvent, PackConfig, Session } from './engine/types';
import { newId, storage } from './storage';

/**
 * Sesi mode Satu HP. Di M4, mode Dua HP memakai reducer yang sama,
 * hanya event-nya lewat Supabase.
 */
export const game = $state<{ session: Session | null }>({ session: storage.loadActive() });

export function startLocal(names: [string, string], config: PackConfig) {
  const questionIds = pickQuestions(QUESTIONS, config, storage.seen());
  storage.setLocalNames(names);
  game.session = createSession({
    id: newId(),
    mode: 'local',
    players: [
      { id: 'p1', name: names[0] },
      { id: 'p2', name: names[1] },
    ],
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
