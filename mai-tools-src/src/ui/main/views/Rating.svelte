<script lang="ts">
    import { averageRating } from '../../../core/ratingList';
    import Divider from '../../shared/Divider.svelte';
    import SongCard from '../../shared/SongCard.svelte';
    import { store } from '../store.svelte';

    let { part }: { part: 'stat' | 'table' } = $props();
    const list = $derived(store.ratingList);
    const stats = $derived([
        ['新曲平均', averageRating(list.rating_new)],
        ['舊曲平均', averageRating(list.rating_others)],
        ['總平均R値', averageRating(store.top)]
    ]);
    const sections = $derived([
        { title: 'new songs', songs: list.rating_new },
        { title: 'others', songs: list.rating_others }
    ]);
</script>

{#if part === 'stat'}
    <div id="rating-stat" class="d-flex align-items-center">
        <table><tbody>
            {#each stats as [label, value]}<tr><td>{label}</td><td class="ps-2">{value}</td></tr>{/each}
        </tbody></table>
    </div>
{:else}
    {#each sections as section}
        <Divider title={section.title} />
        <div class="song-grid row ms-0">
            {#each section.songs as song}<SongCard {song} />{/each}
        </div>
    {/each}
{/if}
