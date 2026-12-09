import type {
  Answer, GameEvent, Match, PackConfig, Player, Question, QuestionLookup, Round, Session,
} from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const isGroup = (playerCount: number) => playerCount >= 3;

/**
 * Membandingkan jawaban semua pemain. Tidak pernah menghasilkan skor, hanya kategori netral.
 * - Jawaban yang dilewati tidak ikut dibandingkan; kurang dari 2 jawaban = "skipped".
 *   (Untuk 2 pemain ini berarti: satu melewati = "skipped", sama seperti sebelumnya.)
 * - Ada teks bebas = "open" (ditampilkan berdampingan).
 * - Opsi: semua sama = "same"; grup dengan mayoritas (> separuh) sama = "close"; lainnya "different".
 * - Skala: rentang 0 = "same", rentang 1 = "close", lebih = "different".
 */
export function compare(q: Question, answers: Answer[]): Match {
  void q;
  const given = answers.filter((a) => a.kind !== 'skipped');
  if (given.length < 2) return 'skipped';
  if (given.some((a) => a.kind === 'text')) return 'open';

  if (given.every((a) => a.kind === 'option')) {
    const counts = new Map<number, number>();
    for (const a of given) counts.set(a.index, (counts.get(a.index) ?? 0) + 1);
    const top = Math.max(...counts.values());
    if (top === given.length) return 'same';
    if (given.length >= 3 && top > given.length / 2) return 'close';
    return 'different';
  }
  if (given.every((a) => a.kind === 'scale')) {
    const values = given.map((a) => a.value);
    const range = Math.max(...values) - Math.min(...values);
    return range === 0 ? 'same' : range === 1 ? 'close' : 'different';
  }
  // Kombinasi tak terduga (mis. data rusak): tampilkan berdampingan saja.
  return 'open';
}

export function emptyRound(): Round {
  return { answers: {}, starredBy: [], nextBy: [] };
}

export function createSession(init: {
  id: string;
  mode: Session['mode'];
  roomCode?: string;
  players: Player[];
  config: PackConfig;
  questionIds: string[];
  at: string;
}): Session {
  return {
    id: init.id,
    mode: init.mode,
    roomCode: init.roomCode,
    players: init.players,
    config: init.config,
    questionIds: init.questionIds,
    rounds: init.questionIds.map(emptyRound),
    qIndex: 0,
    phase: init.questionIds.length ? 'answering' : 'done',
    startedAt: init.at,
  };
}

const isPlayer = (s: Session, id: string) => s.players.some((p) => p.id === id);
const addOnce = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

function withRound(s: Session, i: number, round: Round): Session {
  const rounds = s.rounds.slice();
  rounds[i] = round;
  return { ...s, rounds };
}

/**
 * Reducer murni. Idempoten: event yang sama diterima dua kali tidak mengubah hasil,
 * dan event untuk pertanyaan yang sudah lewat diabaikan (penting untuk realtime).
 */
export function reduce(s: Session, e: GameEvent, lookup: QuestionLookup): Session {
  if (s.phase === 'done') return s;

  switch (e.type) {
    case 'lock': {
      if (s.phase !== 'answering' || e.qIndex !== s.qIndex || !isPlayer(s, e.playerId)) return s;
      const round = s.rounds[s.qIndex];
      if (round.answers[e.playerId]) return s;
      const answers = { ...round.answers, [e.playerId]: e.answer };
      if (s.players.every((p) => answers[p.id])) {
        const q = lookup(s.questionIds[s.qIndex]);
        const match = q ? compare(q, s.players.map((p) => answers[p.id])) : 'open';
        return { ...withRound(s, s.qIndex, { ...round, answers, match }), phase: 'reveal' };
      }
      return withRound(s, s.qIndex, { ...round, answers });
    }

    case 'unlock': {
      if (s.phase !== 'answering' || e.qIndex !== s.qIndex) return s;
      const round = s.rounds[s.qIndex];
      if (!round.answers[e.playerId]) return s;
      const answers = { ...round.answers };
      delete answers[e.playerId];
      return withRound(s, s.qIndex, { ...round, answers });
    }

    case 'star': {
      const round = s.rounds[e.qIndex];
      if (!round?.match || !isPlayer(s, e.playerId)) return s;
      const starredBy = e.starred
        ? addOnce(round.starredBy, e.playerId)
        : round.starredBy.filter((id) => id !== e.playerId);
      return withRound(s, e.qIndex, { ...round, starredBy });
    }

    case 'next': {
      if (s.phase !== 'reveal' || e.qIndex !== s.qIndex || !isPlayer(s, e.playerId)) return s;
      const round = s.rounds[s.qIndex];
      const nextBy = addOnce(round.nextBy, e.playerId);
      const moved = withRound(s, s.qIndex, { ...round, nextBy });
      if (nextBy.length < s.players.length) return moved;
      const last = s.qIndex >= s.questionIds.length - 1;
      return last
        ? { ...moved, phase: 'done', endedAt: e.at }
        : { ...moved, qIndex: s.qIndex + 1, phase: 'answering' };
    }

    case 'end':
      return { ...s, phase: 'done', endedAt: e.at };

    case 'remove': {
      if (!isPlayer(s, e.playerId)) return s;
      const players = s.players.filter((p) => p.id !== e.playerId);
      if (players.length < MIN_PLAYERS) return { ...s, players, phase: 'done', endedAt: e.at };
      return settle({ ...s, players }, lookup, e.at);
    }
  }
}

/**
 * Setelah daftar pemain berubah: kalau semua yang tersisa sudah mengunci, ungkap;
 * kalau semua sudah menekan Lanjut, maju.
 */
function settle(s: Session, lookup: QuestionLookup, at: string): Session {
  const round = s.rounds[s.qIndex];
  if (s.phase === 'answering' && s.players.every((p) => round.answers[p.id])) {
    const q = lookup(s.questionIds[s.qIndex]);
    const match = q ? compare(q, s.players.map((p) => round.answers[p.id])) : 'open';
    return { ...withRound(s, s.qIndex, { ...round, match }), phase: 'reveal' };
  }
  if (s.phase === 'reveal' && s.players.every((p) => round.nextBy.includes(p.id))) {
    const last = s.qIndex >= s.questionIds.length - 1;
    return last ? { ...s, phase: 'done', endedAt: at } : { ...s, qIndex: s.qIndex + 1, phase: 'answering' };
  }
  return s;
}

/** Ronde yang sudah diungkap (punya hasil). */
export function revealedRounds(s: Session) {
  return s.rounds
    .map((round, qIndex) => ({ round, qIndex, questionId: s.questionIds[qIndex] }))
    .filter((r) => r.round.match !== undefined);
}

export interface Summary {
  answered: number;
  counts: Record<Match, number>;
  topics: { qIndex: number; questionId: string; starred: boolean; match: Match }[];
}

export function summarize(s: Session): Summary {
  const counts: Record<Match, number> = { same: 0, close: 0, different: 0, open: 0, skipped: 0 };
  const topics: Summary['topics'] = [];
  const rounds = revealedRounds(s);
  for (const { round, qIndex, questionId } of rounds) {
    const match = round.match!;
    counts[match]++;
    const starred = round.starredBy.length > 0;
    if (starred || match === 'different') topics.push({ qIndex, questionId, starred, match });
  }
  // Yang ditandai ★ didahulukan.
  topics.sort((a, b) => Number(b.starred) - Number(a.starred) || a.qIndex - b.qIndex);
  return { answered: rounds.length, counts, topics };
}
