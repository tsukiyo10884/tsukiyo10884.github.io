<script lang="ts">
    import { isPlateCompleted, PLATE_TYPES, type PlateType } from '../../../core/achievements';
    import { groupBy, levelGroup } from '../../../core/levels';
    import { DIFFICULTIES, FIRST_ERA, OLD_ERA, plateCounts, plateSongs } from '../../../core/plate';
    import Divider from '../../shared/Divider.svelte';
    import SquareCard from '../../shared/SquareCard.svelte';
    import { store } from '../store.svelte';
    import { plate } from './plateState.svelte';

    let { part }: { part: 'stat' | 'table' } = $props();

    const TIPS: Record<PlateType, string> = {
        '極': '全曲/BASIC～MASTER/FULL COMBO',
        '将': '全曲/BASIC～MASTER/RANK SSS',
        '神': '全曲/BASIC～MASTER/ALL PERFECT',
        '舞舞': '全曲/BASIC～MASTER/FULL SYNC DX',
        '覇者': '全曲/BASIC～RE:MASTER/clear'
    };
    const COLORS = { basic: '#81d955', advanced: '#f8b709', expert: '#ff818d', master: '#c346e7', remaster: '#fff' };
    // 白色的 remaster 需要描邊
    const labelStyle = (diff: keyof typeof COLORS) => `color:${COLORS[diff]};` + (diff === 'remaster'
        ? 'text-shadow: 1px 1px 1px black, 1px -1px 1px black, -1px 1px 1px black, -1px -1px 1px black;' : '');
    const short = (diff: string) => diff.toUpperCase().slice(0, 3);

    $effect(() => { store.loadRemoved(); });

    const version = $derived(plate.version);
    const isOld = $derived(version?.versionName === OLD_ERA);
    const isFirst = $derived(version?.versionName === FIRST_ERA);
    const songs = $derived.by(() => {
        const removed = store.removed[store.region];
        return version && removed
            ? plateSongs(store.data!.songs, version.versionName, store.context, removed)
            : [];
    });
    const plateName = $derived(plate.type === '覇者' ? '' : version?.plateName ?? '');

    const counts = $derived(plate.type ? plateCounts(songs, plate.type) : null);
    const table = $derived(counts
        ? DIFFICULTIES.filter(d => d === 'remaster' ? isOld : counts[d].total > 0).map(d => ({ d, ...counts[d] }))
        : []);

    // 進度表由高難度排到低難度，只有舊筐體合併版包含 Re:MASTER
    const groups = $derived([...DIFFICULTIES].reverse().slice(isOld ? 0 : 1).map(difficulty => ({
        difficulty,
        levels: groupBy(
            songs.filter(s => s.difficulty === difficulty).sort((a, b) => b.internalLevel! - a.internalLevel!),
            s => levelGroup(s.internalLevel!)
        ).map(([level, list]) => [level, list
            .map(song => ({ song, completed: isPlateCompleted(song, plate.type!) }))
            .filter(c => store.matches(store.completion, c.completed))] as const)
            .filter(([, list]) => list.length > 0)
    })));

    // 第一個難度預設展開
    let toggled = $state<Record<string, boolean>>({});
    const isOpen = (difficulty: string, index: number) => toggled[difficulty] ?? index === 0;

    const summary = $derived(PLATE_TYPES.map(type => plateCounts(songs, type)));

    const buttonClass = (name: string) =>
        name === '真' || name === '舞' || name === '覇者' ? 'col-6' : name === '輝' ? 'col-12' : 'col-3';
    const choose = (v: { versionName: string; plateName: string }) => {
        plate.version = v;
        plate.type = v.plateName === '覇者' ? '覇者' : null;
        toggled = {};
    };
</script>

{#if part === 'stat'}
    {#if plate.type}
        <div id="plate-stat" class="difficulty-counts d-flex align-items-center">
            <table class="difficulty-table text-center"><tbody>
                {#each table as row (row.d)}
                    <tr>
                        <td class="text-shadow-black" style={labelStyle(row.d)}>{short(row.d)}</td>
                        <td class="ps-2">{row.completed}</td>
                        <td>/</td>
                        <td>{row.total}</td>
                        <td class="ps-2">=</td>
                        <td class="ps-2">{(row.completed / row.total * 100).toFixed(2)}%</td>
                    </tr>
                {/each}
            </tbody></table>
        </div>
    {/if}
{:else if !version}
    <div class="row g-2">
        {#each store.versions as v}
            <div class={buttonClass(v.plateName)}>
                <button class="w-100 plate-version-button" onclick={() => choose(v)}>
                    <span style="font-size: 16px;">{v.plateName}</span><br />
                    <span style="font-size: 14px;">{v.versionName}</span>
                </button>
            </div>
        {/each}
    </div>
{:else if !plate.type}
    <div class="pt-2">
        <div id="summary-table">
            <table class="text-center">
                <thead>
                    <tr>
                        <th></th>
                        {#each PLATE_TYPES as type}<th colspan="3">{isFirst && type === '将' ? '-' : `${version.plateName}${type}`}</th>{/each}
                    </tr>
                </thead>
                <tbody>
                    {#each DIFFICULTIES.filter(d => d !== 'remaster' || isOld) as diff}
                        <tr>
                            <td class="text-shadow-black difficulty-label" style={labelStyle(diff)}>{short(diff)}</td>
                            {#each summary as c}<td class="ps-2">{c[diff].completed}</td><td>/</td><td>{c[diff].total}</td>{/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    </div>
    <hr />
    {#if isFirst}<div class="col-9 text-center">※初代100%就AP，因此沒有真将</div>{/if}
    <div class="row">
        {#each PLATE_TYPES as type}
            <div class="col">
                {#if isFirst && type === '将'}
                    <button class="w-100" disabled>不存在</button>
                {:else}
                    <button class="w-100" onclick={() => { plate.type = type; toggled = {}; }}>{version.plateName}{type}</button>
                {/if}
            </div>
        {/each}
    </div>
{:else}
    <div class="section-title text-shadow-black">
        <b id="plate-progress-title">{plateName}{plate.type}({version.versionName})進度</b>
        <div class="tips">{isOld ? TIPS[plate.type!].replace('～MASTER/', '～RE:MASTER/') : TIPS[plate.type!]}</div>
    </div>
    {#each groups as group, index (group.difficulty)}
        {@const open = isOpen(group.difficulty, index)}
        <div class="col-12">
            <div class="d-flex align-items-center my-3 collapse-toggle" aria-expanded={open} role="button" tabindex="0"
                onclick={() => toggled[group.difficulty] = !open}
                onkeydown={(e) => e.key === 'Enter' && (toggled[group.difficulty] = !open)}>
                <b class="difficulty-collapse"><span class="collapse-icon">{open ? '－' : '＋'}</span> {group.difficulty.toUpperCase()}</b>
            </div>
            <div id="diff-{group.difficulty}" class="collapse row w-100 ms-0" class:show={open}>
                {#each group.levels as [level, list] (level)}
                    <Divider title={level} outer="col-12 d-flex align-items-center my-2 p-0" />
                    <div class="square-song-grid col-12 row ms-0 mb-3 p-0">
                        {#each list as { song, completed } (song)}<SquareCard {song} {completed} />{/each}
                    </div>
                {/each}
            </div>
        </div>
    {/each}
{/if}
