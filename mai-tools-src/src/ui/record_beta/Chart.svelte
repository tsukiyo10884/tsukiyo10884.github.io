<script lang="ts">
    import { SCORE_THRESHOLDS } from '../../core/achievements';
    import { toNumber, type PlayRecord } from '../record/record';

    let { runs }: { runs: PlayRecord[] } = $props();

    const scores = $derived(runs.map(r => toNumber(r.score)));
    const low = $derived(Math.floor(Math.min(...scores) - 0.2));
    const high = $derived(Math.max(low + 1, Math.ceil(Math.max(...scores) + 0.2)));
    const best = $derived(Math.max(...scores));
    // 同分時標最近的一次
    const peak = $derived(scores.lastIndexOf(best));
    const x = (i: number) => 56 + i * 594 / (runs.length - 1);
    const y = (v: number) => 150 - (v - low) / (high - low) * 130;

    // 上下界一定標，中間的評價門檻太擠就略過
    const lines = $derived.by(() => {
        const shown = [low, high];
        for (const { score } of [...SCORE_THRESHOLDS].reverse()) {
            if (score > low && score < high && shown.every(v => Math.abs(y(v) - y(score)) >= 12)) shown.push(score);
        }
        return shown;
    });
    // 次數多時時間標籤隔幾個標一次
    const step = $derived(Math.ceil(runs.length / 10));
</script>

<div class="panel">
    <svg viewBox="0 0 680 175" width="100%" role="img" aria-label="達成率變化">
        {#each lines as v}
            <line x1="50" x2="670" y1={y(v)} y2={y(v)} />
            <text x="0" y={y(v) + 4}>{v}%</text>
        {/each}
        <line class="peak" x1="50" x2={x(peak)} y1={y(best)} y2={y(best)} />
        <polyline points={scores.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        {#each runs as r, i}
            <circle cx={x(i)} cy={y(scores[i])} r={scores[i] === best ? 6 : 4} class:best={scores[i] === best}>
                <title>{r.date}　{r.score}</title>
            </circle>
            {#if i % step === 0}<text x={x(i)} y="170" text-anchor="middle">{r.date.slice(-5)}</text>{/if}
        {/each}
        <text class="peak" x={x(peak)} y={y(best) - 10} text-anchor="middle">{best.toFixed(4)}%</text>
    </svg>
</div>
