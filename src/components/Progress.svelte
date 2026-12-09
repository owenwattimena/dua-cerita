<script lang="ts">
  import type { Session } from '../lib/engine/types';
  let { s }: { s: Session } = $props();
</script>

<div class="progress" aria-hidden="true">
  {#each s.questionIds as _, i}<i class:done={i < s.qIndex} class:now={i === s.qIndex}></i>{/each}
</div>
<span class="count" aria-label="Pertanyaan {s.qIndex + 1} dari {s.questionIds.length}">{s.qIndex + 1}/{s.questionIds.length}</span>

<style>
  .progress { flex: 1; }
</style>
