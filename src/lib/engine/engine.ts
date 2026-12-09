import type {
  Answer, GameEvent, Match, PackConfig, Player, Question, QuestionLookup, Round, Session,
} from './types';

/** Membandingkan dua jawaban. Tidak pernah menghasilkan skor, hanya kategori netral. */
export function compare(q: Question, a: Answer, b: Answer): Match {
  if (a.kind === 'skipped' || b.kind === 'skipped') return 'skipped';
  if (a.kind === 'text' || b.kind === 'text') return 'open';
  if (a.kind === 'option' && b.kind === 'option') return a.index === b.index ? 'same' : 'different';
  if (a.kind === 'scale' && b.kind === 'scale') {
    const diff = Math.abs(a.value - b.value);
    return diff === 0 ? 'same' : diff === 1 ? 'close' : 'different';
  }
  // Kombinasi tak terduga (mis. data rusak): tampilkan berdampingan saja.
  void q;
  return 'open';
}

export function emptyRound(): Round {
  return { answers: {}, starredBy: [], nextBy: [] };
}

export function createSession(init: {
  id: string;
  mode: Session['mode'];
  roomCode?: string;
  players: [Player, Player];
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
      const [a, b] = s.players.map((p) => answers[p.id]);
      if (a && b) {
        const q = lookup(s.questionIds[s.qIndex]);
        const match = q ? compare(q, a, b) : 'open';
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
  }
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
