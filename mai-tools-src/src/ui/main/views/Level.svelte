<script lang="ts">
    import { ACHIEVEMENT_GROUPS, isAchieved } from '../../../core/achievements';
    import { formatLevel, groupBy } from '../../../core/levels';
    import Divider from '../../shared/Divider.svelte';
    import SquareCard from '../../shared/SquareCard.svelte';
    import { store } from '../store.svelte';
    import { applyLevel, level } from './levelState.svelte';

    let { part }: { part: 'stat' | 'table' } = $props();

    const songs = $derived(store.data!.songs.filter(s =>
        s.internalLevel! >= level.applied.min && s.internalLevel! <= level.applied.max));
    const done = $derived(songs.filter(s => isAchieved(s, level.goal)).length);
    const groups = $derived(groupBy(songs, s => formatLevel(s.internalLevel))
        .sort(([a], [b]) => parseFloat(b) - parseFloat(a))
        .map(([name, list]) => [name, list
            .map(song => ({ song, completed: isAchieved(song, level.goal) }))
            .filter(c => store.matches(store.completion, c.completed))] as const)
        .filter(([, list]) => list.length > 0));
</script>

{#if part === 'stat'}
    <div id="level-stat" class="d-flex flex-column align-items-center justify-content-center pt-2" style="min-height: 100px;">
        <div class="level-list row d-flex align-items-center justify-content-center">
            <div class="col-3">
                <input type="number" id="level-min" class="form-control" placeholder="最低等級" bind:value={level.draft.min} />
            </div>
            <div class="col-1">
                <span class="align-middle">～</span>
            </div>
            <div class="col-3">
                <input type="number" id="level-max" class="form-control" placeholder="最高等級" bind:value={level.draft.max} />
            </div>
            <div class="col-3" style="text-align: center;">
                <button id="btn-search" onclick={applyLevel}>査詢</button>
            </div>
        </div>
        {#each ACHIEVEMENT_GROUPS as group}
            <div class="mb-2 btn-group" role="group">
                {#each group as value}
                    <input type="radio" class="form-check-input ms-2" name="achievement" id="radio-{value}" {value}
                        autocomplete="off" bind:group={level.goal} onchange={applyLevel}>
                    <label class="form-check-label" for="radio-{value}">{value}</label>
                {/each}
            </div>
        {/each}
        <div id="statText">達成率：{((done / songs.length) * 100).toFixed(2)}% ({done}/{songs.length})</div>
    </div>
{:else}
    <div id="section-title" class="section-title text-shadow-black">
        <b>等級{level.applied.min} ~ {level.applied.max}進度</b>
    </div>
    <div id="level-song-grid" class="square-song-grid col-12 row ms-0">
        {#each groups as [name, list] (name)}
            <Divider title={name} outer="col-12 d-flex align-items-center my-3 p-0"
                line="flex-grow-1 section-divider border-2" />
            {#each list as { song, completed } (song)}<SquareCard {song} {completed} />{/each}
        {/each}
    </div>
{/if}
