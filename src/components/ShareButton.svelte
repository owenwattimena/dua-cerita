<script lang="ts">
  import type { Session } from '../lib/engine/types';
  import { shareSummary } from '../lib/shareImage';

  let { s }: { s: Session } = $props();
  let busy = $state(false);
  let note = $state('');

  async function share() {
    busy = true;
    note = '';
    try {
      const r = await shareSummary($state.snapshot(s) as Session);
      if (r === 'downloaded') note = 'Gambar ringkasan sudah diunduh.';
    } catch {
      note = 'Maaf, gambar gagal dibuat.';
    } finally {
      busy = false;
    }
  }
</script>

<button class="btn btn-paper share" onclick={share} disabled={busy}>
  {busy ? 'Menyiapkan gambar…' : '📤 Bagikan ringkasan'}
</button>
<p class="hint">{s.game === 'kata' ? 'Gambar berisi poin dan satu rantai kata terbaik.' : 'Gambar hanya berisi angka dan topik, tanpa isi jawaban.'}</p>
{#if note}<p class="hint" role="status">{note}</p>{/if}

<style>
  .share { min-height: 46px; font-size: .95rem; }
  .hint { margin: -6px 0 0; text-align: center; font-size: .8rem; color: var(--muted); }
</style>
