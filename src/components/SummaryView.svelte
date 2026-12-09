<script lang="ts">
  import { DIMENSION_INFO, LEVEL_INFO, MATCH_INFO, answerText, dimColor, getQuestion } from '../lib/content';
  import { revealedRounds, summarize } from '../lib/engine/engine';
  import type { Match, Session } from '../lib/engine/types';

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

  const headline = $derived.by(() => {
    const { same, different, close } = sum.counts;
    if (sum.answered === 0) return 'Belum ada pertanyaan yang dibuka. Lain kali, ya.';
    const parts: string[] = [];
    if (same + close) parts.push(`${same + close} titik temu untuk dirayakan`);
    if (different) parts.push(`${different} cerita berbeda untuk didengarkan`);
    return parts.length ? parts.join(', ') + '.' : 'Banyak cerita baru untuk saling didengarkan.';
  });

  const date = $derived(new Date(s.startedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
</script>

<div class="center">
  <h2 class="hand title">{sum.answered ? 'Malam yang seru!' : 'Sesi selesai'}</h2>
  <p class="muted sub">
    {s.players[0].name} &amp; {s.players[1].name} · {s.config.dimensions.map((d) => DIMENSION_INFO[d].name).join(', ')} ·
    {s.config.levels.map((l) => LEVEL_INFO[l].name).join(', ')} · {date}
  </p>
</div>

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

{#if rounds.length}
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
            <span class="tag">{round.starredBy.length ? '★ ' : ''}{MATCH_INFO[round.match!].label}</span>
          </div>
          <p class="q">{q?.prompt}</p>
          {#each s.players as p}
            <p class="a"><b>{p.name}:</b> {answerText(q, round.answers[p.id])}</p>
          {/each}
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
</style>
