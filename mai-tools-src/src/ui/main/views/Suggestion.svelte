<script lang="ts">
    import { SCORE_THRESHOLDS } from '../../../core/achievements';
    import { candidates, gainGroups } from '../../../core/suggestion';
    import Divider from '../../shared/Divider.svelte';
    import SquareCard from '../../shared/SquareCard.svelte';
    import { store } from '../store.svelte';
    import { suggestion, versionTitle } from './suggestionState.svelte';

    let { part }: { part: 'stat' | 'table' } = $props();

    const sections = $derived(store.view === 'axuan'
        ? [{ title: 'all songs', isNewVersion: null }]
        : [{ title: 'new songs', isNewVersion: true }, { title: 'others', isNewVersion: false }]);
    const selected = $derived(suggestion.selected);
    const groups = $derived(selected === null ? [] :
        candidates(store.data!.songs, store.charts, store.top, store.context, { ...selected, rank: suggestion.rank })
            .map(([level, songs]) => [level, songs.filter(s => store.matches(store.played, s.score !== '0.0000%'))] as const)
            .filter(([, songs]) => songs.length > 0));
    // 成就項目交錯分配到左右兩欄
    const columns = [0, 1].map(c => SCORE_THRESHOLDS.slice(1).filter((_, i) => i % 2 === c));
</script>

{#if part === 'stat'}
    {#if selected}
        <div id="suggestion-stat" class="d-flex align-items-center h-100">
            <div class="row g-4">
                {#each columns as column}
                    <div class="col-auto">
                        {#each column as { name }}
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="rating-threshold"
                                    id="threshold-{name}" value={name} bind:group={suggestion.rank}>
                                <label class="form-check-label" for="threshold-{name}">{name}</label>
                            </div>
                        {/each}
                    </div>
                {/each}
            </div>
        </div>
    {/if}
{:else if selected}
    <div class="section-title text-shadow-black">{selected.group === null
        ? `所有等級候選曲(${versionTitle(selected.isNewVersion)})`
        : `等級${selected.group}候選曲(${versionTitle(selected.isNewVersion)})`}</div>
    <div class="square-song-grid col-12 row ms-0" class:text-center={groups.length === 0}>
        {#each groups as [level, songs] (level)}
            <Divider title={level} outer="col-12 d-flex align-items-center my-3 p-0" />
            {#each songs as song}<SquareCard {song} showGain />{/each}
        {:else}
            <div class="col-12 py-5">無</div>
        {/each}
    </div>
{:else}
    {#each sections as section}
        <div>
            <div class="section-title text-shadow-black">{section.title}</div>
            <div class="level-buttons-container mb-3 text-center row">
                {#each gainGroups(store.charts, section.isNewVersion) as [group]}
                    <button class="me-2 col-1 mb-2"
                        onclick={() => suggestion.selected = { group, isNewVersion: section.isNewVersion }}>{group}</button>
                {/each}
                <button class="me-2 col-1 mb-2"
                    onclick={() => suggestion.selected = { group: null, isNewVersion: section.isNewVersion }}>all</button>
            </div>
        </div>
    {/each}
{/if}
