<script lang="ts">
    import type { ChartConfiguration } from 'chart.js';
    import { chart, ratingLine, type ChartColors } from '../../shared/charts';
    import { formatDate } from '../../shared/util';
    import { store } from '../store.svelte';

    const history = $derived([...(store.history ?? [])].reverse());
    const ratingConfig = $derived(ratingLine(
        history.map(e => formatDate(new Date(e.record_date))),
        history.map(e => Number(e.rating)),
        { tooltip: i => [`Rating: ${history[i].rating}`, `Time: ${formatDate(new Date(history[i].record_date), true)}`] }
    ));

    const circle = $derived(store.data!.circle);
    // 超過 1000 的 PT 帶千分位逗號(2,015)
    const members = $derived((circle?.members ?? [])
        .map(m => ({ name: m.name, pt: Number(m.pt.replace(/,/g, '')) }))
        .sort((a, b) => b.pt - a.pt));
    const circleConfig = $derived.by(() => {
        // 在這裡讀出資料，資料變動時才會重畫
        const list = members;
        const self = store.data!.userInfo.name;
        const name = circle?.circleName;
        const subtitle = [`PT: ${circle?.circlePt} | Rank: ${circle?.circleRank}`, `(${circle?.rankingPeriod})`];
        return (colors: ChartColors): ChartConfiguration<'bar'> => ({
            type: 'bar',
            data: {
                labels: list.map(m => m.name),
                datasets: [{
                    label: 'PT',
                    data: list.map(m => m.pt),
                    backgroundColor: list.map(m => m.name === self ? colors.self : colors.bar),
                    datalabels: { anchor: 'end', align: 'top' }
                }]
            },
            options: {
                layout: { padding: { left: 20, right: 20, top: 20, bottom: 40 } },
                plugins: {
                    datalabels: { display: true, color: colors.text, font: { weight: 'bold' }, formatter: (v: number) => v.toLocaleString() },
                    legend: { display: false },
                    title: { display: true, text: name, font: { size: 22, weight: 'bold' }, padding: { bottom: 5 } },
                    subtitle: { display: true, text: subtitle, font: { size: 14, weight: 'normal' }, padding: { bottom: 20 } }
                },
                scales: { y: { beginAtZero: true } }
            }
        });
    });
</script>

{#snippet message(text: string)}<p class="text-center my-4 text-white">{text}</p>{/snippet}

<div class="mt-3">
    <div id="div-rating-chart" class="mb-4 div-chart">
        {#if store.history === undefined}
            {@render message('資料仍在讀取中，請稍後...')}
        {:else if history.length === 0}
            {@render message(store.history === null ? '讀取R值紀錄失敗' : '無R值紀錄')}
        {:else}
            <div id="rating-chart-title" class="text-center mb-3">
                <h5 class="chart-title">Rating變化(近50筆)</h5>
            </div>
            <div class="heavy-hr hr-top"></div>
            <div style="width:850px">
                <canvas id="rating-chart" class="chart" use:chart={ratingConfig}></canvas>
            </div>
            <div class="heavy-hr hr-bottom"></div>
        {/if}
    </div>

    <div id="div-circle-chart" class="mb-4 div-chart">
        {#if circle?.circleName === undefined}
            {@render message('無Circle資料')}
        {:else}
            <div id="circle-chart-title" class="text-center mb-3">
                <h5 class="chart-title">Circle貢獻</h5>
            </div>
            <div class="heavy-hr hr-top"></div>
            <div style="width:850px">
                <canvas id="circle-chart" class="chart" use:chart={circleConfig}></canvas>
            </div>
            <div class="heavy-hr hr-bottom"></div>
        {/if}
    </div>
</div>
