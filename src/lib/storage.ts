import type { Player, Session } from './engine/types';

const KEY = {
  active: (room: string) => `dc:active:${room}`,
  history: 'dc:history',
  seen: 'dc:seen',
  me: 'dc:me',
  names: 'dc:local-names',
};
const HISTORY_MAX = 20;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan penuh atau mode privat: aplikasi tetap jalan tanpa simpan */
  }
}

export const storage = {
  loadActive: (room = 'local') => read<Session | null>(KEY.active(room), null),
  saveActive: (s: Session, room = 'local') => write(KEY.active(room), s),
  clearActive: (room = 'local') => localStorage.removeItem(KEY.active(room)),

  history: () => read<Session[]>(KEY.history, []),
  addHistory(s: Session) {
    const list = [s, ...this.history().filter((h) => h.id !== s.id)].slice(0, HISTORY_MAX);
    write(KEY.history, list);
  },
  removeHistory(id: string) {
    write(KEY.history, this.history().filter((h) => h.id !== id));
  },
  clearHistory: () => localStorage.removeItem(KEY.history),

  seen: () => new Set(read<string[]>(KEY.seen, [])),
  markSeen(ids: string[]) {
    write(KEY.seen, [...new Set([...this.seen(), ...ids])]);
  },

  me: () => read<Player | null>(KEY.me, null),
  setMe: (p: Player) => write(KEY.me, p),

  localNames: () => read<[string, string]>(KEY.names, ['', '']),
  setLocalNames: (n: [string, string]) => write(KEY.names, n),
};

export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
