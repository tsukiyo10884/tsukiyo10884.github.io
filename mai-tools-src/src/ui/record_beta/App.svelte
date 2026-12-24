<script lang="ts">
    import { listen } from '../../protocol';
    import { displayTitle, formatRecordLevel, groupByChart, hasNotes, NOTE_TYPES, slipsOf, toNumber, type PlayRecord } from '../record/record';
    import Chart from './Chart.svelte';
    import Summary from './Summary.svelte';
    import Run from './Run.svelte';

    let records = $state.raw<PlayRecord[]>([]);
    let current = $state(0);
    let mini = $state(false);
    let expanded = $state<number | null>(null);

    listen(message => {
        if (message.type !== 'record') return;
        records = message.payload;
        current = 0;
        expanded = null;
    });

    const charts = $derived(groupByChart(records));
    const runs = $derived(charts[current] ?? []);
    // 只列出這張譜面有的音符種類(STD 沒有 touch)
    const types = $derived(NOTE_TYPES.filter(t =>
        runs.some(r => hasNotes(r, t))));

    const select = (i: number) => { current = i; expanded = null; };
    const best = (list: PlayRecord[]) => Math.max(...list.map(r => toNumber(r.score)));
</script>

{#if !records.length}
    <p class="empty">等待紀錄資料中，請從「最近遊玩曲目」頁面開啟。</p>
{:else}
    <div class="layout" class:mini>
        <aside>
            <div class="head">
                <div>
                    <h1>最近遊玩</h1>
                    <p>{records.length} 次遊玩・{charts.length} 張譜面</p>
                </div>
                <button class="toggle" title={mini ? '展開側欄' : '收合側欄'} onclick={() => mini = !mini}>{mini ? '»' : '«'}</button>
            </div>
            {#each charts as list, i (list[0].no)}
                <button class="song diff-{list[0].difficulty}" class:on={i === current}
                    title="{displayTitle(list[0])}（{list.length} 次）" onclick={() => select(i)}>
                    <img src={list[0].image} alt="">
                    <span class="info">
                        <b>{displayTitle(list[0])}</b>
                        <small><span class="dot">●</span> {formatRecordLevel(list[0].internalLevel)}・最佳 {best(list).toFixed(2)}%</small>
                    </span>
                    <span class="count">{list.length}</span>
                </button>
            {/each}
        </aside>

        <main class="diff-{runs[0].difficulty}">
            <div class="hero">
                <img src={runs[0].image} alt="">
                <div>
                    <h2>{displayTitle(runs[0])}</h2>
                    <span class="chip">{runs[0].difficulty.toUpperCase()} {formatRecordLevel(runs[0].internalLevel)}</span>
                    <span class="mute">{runs[0].type.toUpperCase()}・玩了 {runs.length} 次</span>
                </div>
            </div>

            <Summary {runs} />
            {#if runs.length > 1}<Chart {runs} />{/if}

            <div class="panel">
                <div class="run title">
                    <span>時間</span>
                    <span>達成率</span>
                    <div class="types" style:--n={types.length}>
                        {#each types as type}<span>{type.toUpperCase()}</span>{/each}
                    </div>
                    <span>FAST / LATE</span>
                </div>
                {#each [...runs].reverse() as record (record.no)}
                    <Run {record} {types} slips={types.map(t => slipsOf(record, t))}
                        open={expanded === record.no} toggle={() => expanded = expanded === record.no ? null : record.no} />
                {/each}
            </div>
        </main>
    </div>
{/if}
