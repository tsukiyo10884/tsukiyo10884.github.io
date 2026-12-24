<script lang="ts">
    let { error, warnings }: { error: string; warnings: string[] } = $props();
</script>

{#if error}<div class="alert alert-danger" role="alert" style="white-space: pre-line">{error}</div>{/if}
{#if warnings.length}
    <div class="alert alert-warning" role="alert">{#each warnings as warning}<div>{warning}</div>{/each}</div>
{/if}
