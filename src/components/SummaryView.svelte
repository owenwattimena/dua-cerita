<script lang="ts">
  import { DIMENSION_INFO, MATCH_INFO, answerText, guessLabel, packLabel, playerColor, dimColor, formatNames, getQuestion, levelLabel } from '../lib/content';
  import { revealedRounds, summarize, summarizeGuesses } from '../lib/engine/engine';
  import { summarizeKata } from '../lib/engine/kata';
  import type { Match, Session } from '../lib/engine/types';
  import { guessHeadlineFor, headlineFor } from '../lib/shareImage';

  let { s }: { s: Session } = $props();

  const sum = $derived(summarize(s));
  const rounds = $derived(revealedRounds(s));
  let showAll = $state(false);

  const TILES: { key: Match; color: string }[] = [
    { key: 'same', color: 'var(--match-same)' },
    { key: 'close', color: 'var(--match-close)' },
    { key: 'different', color: 'var(--match-different)' },
    { key: 'open', color: 'var(--paper)' },
    { key: 'skipped', color: 'var(--match-skipped)' },
  ];
  const tiles = $derived(TILES.filter((t) => t.key !== 'open' || sum.counts.open > 0));

  const headline = $derived(headlineFor(sum.counts, sum.answered));

  // Tebak Aku: total untuk seluruh sesi, bukan per orang (tanpa skor).
  const tebak = $derived(s.game === 'tebak');
  const g = $derived(summarizeGuesses(s));
  const guessTiles = $derived([
    { n: g.exact, label: 'tepat', color: 'var(--match-same)' },
    { n: g.near, label: 'hampir', color: 'var(--match-close)' },
    { n: g.miss, label: 'meleset', color: 'var(--match-different)' },
  ]);
  const guessHeadline = $derived(guessHeadlineFor(g.miss, sum.answered));
  const starred = $derived(sum.topics.filter((t) => t.starred));
  // Kata Kita: poin bersama.
  const isKata = $derived(s.game === 'kata');
  const kk = $derived(summarizeKata(s));
  const nameOf = (id?: string) => s.players.find((p) => p.id === id)?.name ?? '';

  const date = $derived(new Date(s.startedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
</script>

<div class="center">
  <h2 class="hand title">{isKata ? 'Hasil Kata Kita' : sum.answered ? (tebak ? 'Tebak-tebakan selesai!' : 'Malam yang seru!') : 'Sesi selesai'}</h2>
  <p class="muted sub">
    {formatNames(s.players)} · {packLabel(s.config)} ·
    {levelLabel(s.config) ? `${levelLabel(s.config)} · ` : ''}{date}
  </p>
</div>

{#if isKata}
<div class="tiles" style="grid-template-columns:1.4fr 1fr">
  <div class="note center tile" style="--c:var(--gold);--tilt:-1.5deg"><b>{kk.total}</b><small>poin bersama</small></div>
  <div class="note center tile" style="--c:var(--match-same);--tilt:1deg"><b>{kk.matched}/{kk.played}</b><small>kata nyambung</small></div>
</div>
<p class="hand headline">{kk.matched ? `${kk.matched} kali pikiran kalian ketemu. Satu kata, dua pikiran!` : 'Belum ketemu kali ini — justru seru melihat ke mana pikiran masing-masing pergi.'}</p>
<p class="muted center disclaimer">Poin ini untuk seru-seruan, bukan ukuran kecocokan.</p>
<div class="stack">
  {#each kk.chains as k, i}
    <div class="paper no-tape item">
      <div class="row" style="align-items:center">
        <b class="kword">{k.start}</b><span class="spacer"></span>
        <span class="tag">{k.matchedAt ? `nyambung · +${k.points}` : k.gaveUp ? 'menyerah' : 'belum nyambung'}</span>
      </div>
      <ol class="turns">
        {#each k.turns as t, n}
          <li class:hit={k.matchedAt === n + 1}>
            {#each s.players as p, j}<span class="kw" style="--c:{playerColor(j)}">{t[p.id] ?? '⏱'}</span>{/each}
          </li>
        {/each}
      </ol>
    </div>
  {/each}
</div>
{:else if tebak}
<div class="tiles" style="grid-template-columns:repeat(3,1fr)">
  {#each guessTiles as t, i}
    <div class="note center tile" style="--c:{t.color};--tilt:{i % 2 ? 1 : -1.5}deg">
      <b>{t.n}</b><small>{t.label}</small>
    </div>
  {/each}
</div>
<p class="hand headline">{guessHeadline}</p>

{#if g.surprises.length}
  <div class="paper">
    <p class="hand topics-title">Paling mengejutkan</p>
    <ol class="topics">
      {#each g.surprises as x}
        <li>{getQuestion(x.questionId)?.prompt ?? x.questionId} <span class="about">— tentang {nameOf(s.rounds[x.qIndex].target)}</span></li>
      {/each}
    </ol>
  </div>
{/if}
{#if starred.length}
  <div class="paper">
    <p class="hand topics-title">Mau dibahas lagi</p>
    <ol class="topics">
      {#each starred as t}<li>★ {getQuestion(t.questionId)?.prompt ?? t.questionId}</li>{/each}
    </ol>
  </div>
{/if}
{:else}
<div class="tiles" style="grid-template-columns:repeat({tiles.length},1fr)">
  {#each tiles as t, i}
    <div class="note center tile" style="--c:{t.color};--tilt:{i % 2 ? 1 : -1.5}deg">
      <b>{sum.counts[t.key]}</b><small>{MATCH_INFO[t.key].label}</small>
    </div>
  {/each}
</div>
<p class="hand headline">{headline}</p>

{#if sum.topics.length}
  <div class="paper">
    <p class="hand topics-title">Topik untuk dibahas</p>
    <ol class="topics">
      {#each sum.topics as t}
        <li>{t.starred ? '★ ' : ''}{getQuestion(t.questionId)?.prompt ?? t.questionId}</li>
      {/each}
    </ol>
  </div>
{/if}

{/if}

{#if rounds.length && !isKata}
  <button class="btn-link all" onclick={() => (showAll = !showAll)} aria-expanded={showAll}>
    {showAll ? 'Sembunyikan jawaban' : `Lihat semua ${rounds.length} jawaban`}
  </button>
  {#if showAll}
    <div class="stack">
      {#each rounds as { round, questionId }}
        {@const q = getQuestion(questionId)}
        <div class="paper no-tape item">
          <div class="row" style="align-items:center">
            {#if q}<span class="chip" style="--c:{dimColor(q.dimension)}">{DIMENSION_INFO[q.dimension].name}</span>{/if}
            <span class="spacer"></span>
            <span class="tag">{round.starredBy.length ? '★ ' : ''}{tebak ? `tentang ${nameOf(round.target)}` : MATCH_INFO[round.match!].label}</span>
          </div>
          <p class="q">{q?.prompt}</p>
          {#if tebak && round.target}
            <p class="a"><b>{nameOf(round.target)} (tokoh):</b> {answerText(q, round.answers[round.target])}</p>
            {#each s.players.filter((p) => p.id !== round.target) as p}
              <p class="a"><b>{p.name} menebak:</b> {answerText(q, round.answers[p.id])} · <i>{guessLabel(round.guesses?.[p.id], round.answers[round.target])}</i></p>
            {/each}
          {:else}
            {#each s.players as p}
              <p class="a"><b>{p.name}:</b> {answerText(q, round.answers[p.id])}</p>
            {/each}
          {/if}
        </div>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .title { font-size: 2.1rem; margin: 4px 0 0; color: var(--paper); }
  .sub { margin: 2px 0 0; font-size: .9rem; }
  .tiles { display: grid; gap: 8px; }
  .tile { padding: 10px 4px; display: grid; }
  .tile b { font-size: 1.5rem; }
  .tile small { font-size: .78rem; }
  .headline { margin: 0; font-size: 1.1rem; color: var(--gold); font-weight: 400; }
  .topics-title { margin: 0 0 8px; font-size: 1.25rem; }
  .topics { margin: 0; padding-left: 20px; display: grid; gap: 8px; font-weight: 600; }
  .all { align-self: center; }
  .item { padding: 14px 16px; }
  .tag { font: 700 .8rem var(--sans); color: var(--ink-soft); text-transform: uppercase; letter-spacing: .04em; }
  .q { margin: 10px 0 6px; font-weight: 800; }
  .a { margin: 4px 0 0; }
  .disclaimer { margin: -6px 0 0; font-size: .85rem; }
  .kword { font: 800 1.1rem var(--sans); text-transform: uppercase; letter-spacing: .04em; }
  .turns { margin: 8px 0 0; padding-left: 22px; display: grid; gap: 6px; }
  .turns li { display: flex; flex-wrap: wrap; gap: 6px; }
  .kw { background: var(--c); color: var(--ink); border-radius: 8px; padding: 2px 8px; font: 700 .85rem var(--sans); text-transform: uppercase; }
  .hit .kw { outline: 2px solid var(--ink); }
  .about { font-weight: 400; color: var(--ink-soft); }
</style>
