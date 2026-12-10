import { MATCH_INFO, formatNames, levelLabel, packLabel } from './content';
import { summarize, summarizeGuesses } from './engine/engine';
import { summarizeKata } from './engine/kata';
import type { Match, Session } from './engine/types';

/**
 * Gambar ringkasan untuk dibagikan (1080×1350, rasio feed Instagram).
 * Sengaja TANPA isi jawaban: hanya nama, dimensi, dan jumlah per kategori (PRD §8).
 */
const W = 1080;
const H = 1350;
const C = {
  night: '#1a1826', wall: '#2e2a44', wall2: '#3a3552', wood: '#9a7250', woodTop: '#b88c66', woodDark: '#4a3628',
  paper: '#efe8d8', ink: '#2a2530', inkSoft: '#5a5060', gold: '#e9b96e', orange: '#f0875a', text: '#e9e4f0', muted: '#a7a1b8',
  same: '#b8e0b0', close: '#efdd86', different: '#b6d0f0', skipped: '#a7a1b8',
};
const HAND = 'Kalam, "Comic Sans MS", cursive';
const SANS = 'Nunito, system-ui, sans-serif';

export function headlineFor(counts: Record<Match, number>, answered: number): string {
  if (answered === 0) return 'Belum ada pertanyaan yang dibuka.';
  const parts: string[] = [];
  const meet = counts.same + counts.close;
  if (meet) parts.push(`${meet} titik temu untuk dirayakan`);
  if (counts.different) parts.push(`${counts.different} cerita berbeda untuk didengarkan`);
  return parts.length ? parts.join(', ') + '.' : 'Banyak cerita baru untuk saling didengarkan.';
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Tebak Aku: kalimat pengantar dari total tebakan (bukan skor per orang). */
export function guessHeadlineFor(miss: number, answered: number): string {
  if (answered === 0) return 'Belum ada pertanyaan yang dibuka.';
  return miss
    ? `${miss} tebakan meleset — itu bahan cerita terbaik malam ini.`
    : 'Kalian sudah saling kenal dengan baik. Coba level yang lebih dalam!';
}

/** Kata Kita: kalimat pengantar. */
export function kataHeadlineFor(matched: number): string {
  return matched
    ? `${matched} kali pikiran kalian ketemu. Satu kata, dua pikiran!`
    : 'Belum ketemu kali ini — justru seru melihat ke mana pikiran masing-masing pergi.';
}

/** Kata Kita: rantai terbaik untuk gambar (paling cepat nyambung), mis. "NASI → MAKANAN · BERAS → PETANI". */
export function bestChain(s: Session): string | null {
  const { chains } = summarizeKata(s);
  const best = [...chains].filter((k) => k.matchedAt).sort((a, b) => a.matchedAt! - b.matchedAt!)[0] ?? chains[0];
  if (!best) return null;
  const parts = best.turns.map((t, i) =>
    best.matchedAt === i + 1 ? (t[s.players[0].id] ?? '') : s.players.map((p) => t[p.id] ?? '⏱').join(' · '),
  );
  return [best.start, ...parts].join(' → ').toUpperCase();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function renderSummaryImage(s: Session): Promise<Blob> {
  // Pastikan font sudah siap supaya gambar tidak memakai font cadangan.
  await Promise.all([
    document.fonts.load(`700 80px Kalam`), document.fonts.load(`400 40px Kalam`),
    document.fonts.load(`800 40px Nunito`), document.fonts.load(`600 30px Nunito`),
  ]).catch(() => undefined);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const sum = summarize(s);

  // Dinding malam + bintang
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, C.night); bg.addColorStop(0.4, C.wall); bg.addColorStop(1, C.wall2);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff55';
  for (const [x, y, r] of [[160, 90, 2], [820, 70, 2.5], [930, 200, 2], [400, 150, 1.5], [660, 230, 1.5], [90, 260, 2]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Bulan
  ctx.fillStyle = '#efdd86'; ctx.beginPath(); ctx.arc(920, 120, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.night; ctx.beginPath(); ctx.arc(944, 104, 40, 0, Math.PI * 2); ctx.fill();

  // Judul
  ctx.textAlign = 'center';
  ctx.fillStyle = C.paper; ctx.font = `700 104px ${HAND}`;
  const tebak = s.game === 'tebak';
  const isKata = s.game === 'kata';
  const kk = summarizeKata(s);
  ctx.fillText('Dua Cerita', W / 2, 220);
  ctx.fillStyle = C.gold; ctx.font = `400 40px ${HAND}`;
  ctx.fillText(
    isKata ? '🔤 Kata Kita — satu kata, dua pikiran' : tebak ? '🔮 Tebak Aku — saling menebak, saling bercerita' : 'Kenali ceritanya, pahami orangnya.',
    W / 2, 280,
  );

  // Nama + paket
  ctx.fillStyle = C.text; ctx.font = `800 54px ${SANS}`;
  const who = formatNames(s.players);
  // Nama panjang (grup) dikecilkan supaya muat satu baris.
  while (ctx.measureText(who).width > W - 160 && parseInt(ctx.font.split(' ')[1]) > 34) {
    ctx.font = `800 ${parseInt(ctx.font.split(' ')[1]) - 4}px ${SANS}`;
  }
  ctx.fillText(who, W / 2, 400);
  ctx.fillStyle = C.muted; ctx.font = `600 32px ${SANS}`;
  const dims = packLabel(s.config, true);
  const levels = levelLabel(s.config) ? ` · ${levelLabel(s.config)}` : '';
  ctx.fillText(isKata ? `${dims} · ${kk.played} kata` : `${dims}${levels} · ${sum.answered} pertanyaan`, W / 2, 455);

  // Kartu angka (sticky note)
  const g = summarizeGuesses(s);
  const tiles: { n: number | string; label: string; color: string }[] = isKata
    ? [
        { n: kk.total, label: 'poin bersama', color: C.gold },
        { n: `${kk.matched}/${kk.played}`, label: 'kata nyambung', color: C.same },
      ]
    : tebak
    ? [
        { n: g.exact, label: 'tepat', color: C.same },
        { n: g.near, label: 'hampir', color: C.close },
        { n: g.miss, label: 'meleset', color: C.different },
      ]
    : (['same', 'close', 'different', 'open', 'skipped'] as Match[])
        .filter((k) => k !== 'open' || sum.counts.open)
        .map((k) => ({
          n: sum.counts[k],
          label: MATCH_INFO[k].label,
          color: { same: C.same, close: C.close, different: C.different, open: C.paper, skipped: C.skipped }[k],
        }));
  const gap = 28, tw = (W - 160 - gap * (tiles.length - 1)) / tiles.length, th = 230, ty = 530;
  tiles.forEach((t, i) => {
    const x = 80 + i * (tw + gap);
    ctx.save();
    ctx.translate(x + tw / 2, ty + th / 2);
    ctx.rotate(((i % 2 ? 1 : -1.5) * Math.PI) / 180);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(-tw / 2 + 6, -th / 2 + 10, tw, th);
    ctx.fillStyle = t.color; ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.fillStyle = C.ink; ctx.textAlign = 'center';
    ctx.font = `800 96px ${SANS}`; ctx.fillText(String(t.n), 0, 10);
    ctx.font = `600 32px ${SANS}`; ctx.fillText(t.label, 0, 70);
    ctx.restore();
  });

  // Kalimat pengantar
  ctx.fillStyle = C.gold; ctx.font = `400 46px ${HAND}`; ctx.textAlign = 'center';
  const headline = isKata
    ? kataHeadlineFor(kk.matched)
    : tebak
      ? guessHeadlineFor(g.miss, sum.answered)
      : headlineFor(sum.counts, sum.answered);
  wrap(ctx, headline, W - 200).forEach((line, i) => ctx.fillText(line, W / 2, 870 + i * 60));

  // Catatan kertas
  const py = 1010, ph = 120;
  ctx.save();
  ctx.translate(W / 2, py + ph / 2); ctx.rotate((-1 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; roundRect(ctx, -380 + 6, -ph / 2 + 10, 760, ph, 18); ctx.fill();
  ctx.fillStyle = C.paper; roundRect(ctx, -380, -ph / 2, 760, ph, 18); ctx.fill();
  ctx.fillStyle = '#f3e7b8cc'; ctx.fillRect(-60, -ph / 2 - 16, 120, 32);
  ctx.fillStyle = C.ink; ctx.font = `700 40px ${HAND}`; ctx.textAlign = 'center';
  const chain = isKata ? bestChain(s) : null;
  if (chain) {
    ctx.font = `800 34px ${SANS}`;
    const lines = wrap(ctx, chain, 700).slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, 0, (lines.length === 1 ? 12 : -10) + i * 44));
  } else {
    ctx.fillText(tebak ? 'Tebakan meleset? Itu bagian serunya.' : 'Tidak ada jawaban benar atau salah.', 0, 14);
  }
  ctx.restore();
  if (isKata) {
    ctx.fillStyle = C.muted; ctx.font = `600 26px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('Poin untuk seru-seruan, bukan ukuran kecocokan.', W / 2, py + ph + 50);
  }

  // Meja kayu
  ctx.fillStyle = C.wood; ctx.fillRect(0, H - 150, W, 150);
  ctx.fillStyle = C.woodTop; ctx.fillRect(0, H - 150, W, 12);
  ctx.fillStyle = '#f3e2c8'; ctx.font = `600 30px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText('owenwattimena.github.io/dua-cerita', W / 2, H - 62);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), 'image/png'),
  );
}

/** Bagikan lewat Web Share API (HP); jika tidak didukung, unduh PNG. */
export async function shareSummary(s: Session): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderSummaryImage(s);
  const file = new File([blob], 'dua-cerita.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Dua Cerita', text: 'Kenali ceritanya, pahami orangnya.' });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: 'dua-cerita.png' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
