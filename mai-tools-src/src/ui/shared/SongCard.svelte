<script lang="ts">
    import { difficultyClass, openSongDetail, tilt } from './util';

    let { song }: {
        song: {
            title: string; type: string; difficulty: string; image: string;
            internalLevel: number | string | null; score: string; rating?: number;
        };
    } = $props();
    const deg = tilt();
    const level = $derived(!song.internalLevel ? '' :
        isNaN(Number(song.internalLevel)) ? song.internalLevel : Number(song.internalLevel).toFixed(1));
</script>

{#if song.rating !== 0}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="song-card difficulty-{difficultyClass(song.difficulty)} deg{deg}" onclick={() => openSongDetail(song)}>
        <img src={song.image} class="song-image" alt={song.title} />
        <div class="song-overlay"></div>
        <div class="song-info-block">
            <div class="rating-block-song-title song-content text-shadow-black">{song.title}</div>
            <div class="rating-block-inner-level song-content text-shadow-black">{level} | {song.type.toUpperCase()}</div>
            <div class="rating-block-score song-content text-shadow-black">{song.score}</div>
            {#if song.rating !== undefined}
                <div class="rating-block-rating song-content text-shadow-black deg{deg}">{song.rating}</div>
            {/if}
        </div>
        <div class="card-decoration"></div>
    </div>
{/if}
