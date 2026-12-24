<script lang="ts">
    import { chart, ratingLine } from '../shared/charts';
    import { connect } from '../shared/connection.svelte';
    import Divider from '../shared/Divider.svelte';
    import Footer from '../shared/Footer.svelte';
    import Status from '../shared/Status.svelte';
    import { displayTitle, formatRecordLevel, typeLabel, type PlayRecord } from './record';

    let records = $state.raw<PlayRecord[] | null>(null);
    let dates = $state.raw<string[]>([]);
    let selected = $state<string[]>([]);
    let only = $state({ newRecord: false, highest: false, newDx: false });
    let open = $state<Record<number, boolean>>({});

    const status = connect(
        '如果看到這行字超過5秒，代表資料沒傳成功，請回maimai-net重整後再試一次',
        '連線中，請勿關閉maimai-net...曲數較多請耐心等候...',
        message => {
            if (message.type !== 'record') return;
            records = message.payload as PlayRecord[];
            dates = [...new Set(records.map(r => r.date.substring(0, 10)))]
                .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
            selected = [...dates];
        }
    );

    const filtered = $derived.by(() => {
        let list = (records ?? []).filter(r => selected.includes(r.date.substring(0, 10)));
        if (only.newRecord) list = list.filter(r => r.score_new_record);
        if (only.newDx) list = list.filter(r => r.dx_score_new_record);
        if (only.highest) {
            const best = new Map<string, PlayRecord>();
            for (const r of list) {
                const key = `${r.title}_${r.type}_${r.difficulty}`;
                const kept = best.get(key);
                if (!kept || parseFloat(r.score) > parseFloat(kept.score)) best.set(key, r);
            }
            list = [...best.values()];
        }
        return list;
    });

    // 只保留 rating 有變動的點
    const changes = $derived((records ?? []).filter((r, i, all) => i === all.length - 1 || r.rating !== all[i + 1].rating));
    const chartConfig = $derived(ratingLine(changes.map(r => r.date), changes.map(r => Number(r.rating)), { hideDates: true }));

    const expandAll = (value: boolean) => open = Object.fromEntries(filtered.map(r => [r.no, value]));

    const openBeta = () => {
        const child = window.open('record_beta.html');
        const onMessage = (event: MessageEvent) => {
            if (event.source !== child || event.origin !== location.origin || event.data?.type !== 'ready') return;
            window.removeEventListener('message', onMessage);
            child!.postMessage({ type: 'record', payload: records }, location.origin);
        };
        window.addEventListener('message', onMessage);
    };
</script>

<div class="main mb-5">
    <Status error={status.error} warnings={status.warnings} />
    {#if !records && !status.error}
        <Divider title={status.message} />
    {/if}
    {#if records}<button id="beta" onclick={openBeta}>新版頁面(beta版)</button>{/if}
    <div id="result-container" class="my-4" class:d-none={!records}>
        <div id="div-rating-chart" class="mb-4">
            <div id="rating-chart-title" class="text-center mb-3">
                <h5>近50首Rating變化</h5>
            </div>
            <div class="heavy-hr"></div>
            <div style="width: 850px;">
                {#if records}<canvas id="rating-chart" height="100" class="my-4" use:chart={chartConfig}></canvas>{/if}
            </div>
            <div class="heavy-hr"></div>
        </div>
        <div id="filters" class="d-flex justify-content-center mb-3">
            <div id="date-button-group">
                <span class="me-2 align-self-center">遊玩日期：</span>
                {#each dates as date, i}
                    <input type="checkbox" id="date-filter-{i}" name="date-filter" value={date} class="ms-2" bind:group={selected}>
                    <label for="date-filter-{i}">{date}</label>
                {/each}
            </div>
        </div>
        <div id="filters" class="d-flex justify-content-center mb-3">
            <input type="checkbox" id="btn-new-record" class="ms-2" bind:checked={only.newRecord}>
            <label for="btn-new-record">只顯示新記錄</label>
            <input type="checkbox" id="btn-highest-score" class="ms-2" bind:checked={only.highest}>
            <label for="btn-highest-score">只顯示最高分</label>
            <input type="checkbox" id="btn-new-dx-record" class="ms-2" bind:checked={only.newDx}>
            <label for="btn-new-dx-record">只顯示DX新記錄</label>
        </div>
        <div class="d-flex justify-content-center mb-3">
            <span class="me-2 align-self-center">詳細資料：</span>
            <button class="me-2" onclick={() => expandAll(true)}>展開全部</button>
            <button onclick={() => expandAll(false)}>收合全部</button>
        </div>
        <table id="song-table" class="text-center w-100">
            <thead>
                <tr>
                    <th>封面</th>
                    <th>定數</th>
                    <th class="text-start">曲名</th>
                    <th>成績</th>
                    <th>DX成績</th>
                    <th>遊玩時間</th>
                    <th>詳細</th>
                </tr>
            </thead>
            <tbody>
                {#each filtered as song (song.no)}
                    <tr class="tr-{song.difficulty} toggle-row text-white" onclick={() => open[song.no] = !open[song.no]}>
                        <td><img src={song.image} width="30" alt=""></td>
                        <td><span class="text-drop-shadow">{formatRecordLevel(song.internalLevel)}</span></td>
                        <td class="text-start"><span class="text-drop-shadow"><span class="song-tag">{typeLabel(song)}</span> {displayTitle(song)}</span></td>
                        <td class="text-end"><span class="text-drop-shadow">{#if song.score_new_record}<span class="new-record">NEW!</span>{/if}{song.score}</span></td>
                        <td class="text-end"><span class="text-drop-shadow">{#if song.dx_score_new_record}<span class="new-record">NEW!</span>{/if}{song.dx_score}</span></td>
                        <td><span class="text-drop-shadow">{song.date}</span></td>
                        <td style="cursor: pointer;"><span class="text-drop-shadow">{open[song.no] ? '－' : '＋'}</span></td>
                    </tr>
                    <tr class="detail-row" style:display={open[song.no] ? undefined : 'none'}>
                        <td colspan="7" style="background:#f9f9f9;width: 100%">
                            <div class="row f_12 px-2">
                                <div class="col-md-3 pt-2">
                                    <p class="fw-bold text-start text-danger mb-1">{song.track}</p>
                                    <img src={song.image} alt={song.title} width="120">
                                    <div>
                                        <div><strong>{displayTitle(song)}</strong></div>
                                        <div>{formatRecordLevel(song.internalLevel)} | {song.difficulty === 'utage' ? song.title.substring(1, 2) : song.type.toUpperCase()}</div>
                                    </div>
                                </div>
                                <div class="col-md-5 p-0">
                                    <table class="detail-table">
                                        <thead>
                                            <tr><th>類型</th><th>Critical Perfect</th><th>Perfect</th><th>Great</th><th>Good</th><th>Miss</th></tr>
                                        </thead>
                                        <tbody>
                                            {#each Object.entries(song.notes) as [type, stats]}
                                                <tr>
                                                    <td>{type}</td>
                                                    <td class="cp">{stats.critical_perfect}</td>
                                                    <td class="p">{stats.perfect}</td>
                                                    <td class="g">{stats.great}</td>
                                                    <td class="good">{stats.good}</td>
                                                    <td class="m">{stats.miss}</td>
                                                </tr>
                                            {/each}
                                        </tbody>
                                    </table>
                                </div>
                                <div class="col px-4 pt-3">
                                    <div>
                                        <span class="fast">FAST: {song.fast}</span> |
                                        <span class="late">LATE: {song.late}</span>
                                    </div>
                                    <div>Rating: {song.rating} {song.rating_plus}</div>
                                    <div>Max Combo: {song.max_combo}</div>
                                    <div>Max Sync: {song.max_sync.replace('―', '-')}</div>
                                    <div class="dx-score mt-3">DX SCORE: {song.dx_score}</div>
                                    {#if song.star}<div class="d-flex justify-content-end w-100"><img src={song.star} alt="Star" height="15"></div>{/if}
                                    <div class="d-flex justify-content-center w-100 mt-1">
                                        <img src={song.achive_1} alt="Achieve 1" height="40">
                                        <img src={song.achive_2} alt="Achieve 2" height="40">
                                    </div>
                                </div>
                            </div>
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </div>
</div>
<Footer />
