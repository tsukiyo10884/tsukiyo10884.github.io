<script lang="ts">
    import { JUDGES, NOTE_TYPES, rankOf, slipsOf, toNumber, type PlayRecord } from '../record/record';

    let { runs }: { runs: PlayRecord[] } = $props();

    const best = $derived(Math.max(...runs.map(r => toNumber(r.score))));
    const last = $derived(runs[runs.length - 1]);
    const change = $derived(runs.length > 1 ? toNumber(last.score) - toNumber(runs[runs.length - 2].score) : null);
    const growth = $derived(runs.length > 1 ? toNumber(last.score) - toNumber(runs[0].score) : null);

    // 失誤總數最多的音符種類
    const worst = $derived.by(() => NOTE_TYPES
        .map(type => {
            const counts = runs.reduce((sum, r) => slipsOf(r, type).map((n, i) => sum[i] + n), [0, 0, 0]);
            return { type, counts, total: counts[0] + counts[1] + counts[2] };
        })
        .sort((a, b) => b.total - a.total)[0]);

    const signed = (value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(4)}`;
</script>

<div class="kpis">
    <div class="panel"><span class="mute">最佳</span><b>{best.toFixed(4)}%</b>{rankOf(best)}</div>
    <div class="panel">
        <span class="mute">最近一次</span><b>{last.score}</b>
        {#if change === null}<span class="mute">第 1 次</span>
        {:else}<span class={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(4)}</span>{/if}
    </div>
    <div class="panel">
        <span class="mute">進步幅度</span>
        <b class={growth === null ? '' : growth >= 0 ? 'up' : 'down'}>{growth === null ? '—' : signed(growth)}</b>
        第一次到最近一次
    </div>
    <div class="panel">
        <span class="mute">最常失誤</span><b>{worst.total ? worst.type.toUpperCase() : '—'}</b>
        {#each JUDGES as judge, i}<span class={judge.key}>{judge.label} {worst.counts[i]} </span>{/each}
    </div>
</div>
