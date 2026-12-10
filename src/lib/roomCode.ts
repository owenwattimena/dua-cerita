/**
 * Bagian kecil mode Dua HP yang dibutuhkan sebelum masuk ruang (kode, cek konfigurasi).
 * Dipisah dari room.svelte.ts supaya Supabase baru dimuat saat ruang dibuka.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const REALTIME_READY = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Tanpa O/0/I/1 supaya mudah dibacakan. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newRoomCode = () =>
  'DC-' + Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
export const normalizeCode = (raw: string) => {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^DC/, '');
  return c.length === 4 && [...c].every((ch) => ALPHABET.includes(ch)) ? `DC-${c}` : null;
};

