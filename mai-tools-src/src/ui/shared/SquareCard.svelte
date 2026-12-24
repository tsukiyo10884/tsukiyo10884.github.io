<script lang="ts">
    import { difficultyClass, openSongDetail, tilt } from './util';

    interface Props {
        song: {
            title: string; type: string; image: string;
            difficulty?: string; internalLevel?: number | null; score?: string;
            targetRating?: number; ratingGain?: string;
        };
        completed?: boolean;
        /** 候選曲卡片要多顯示目標 rating */
        showGain?: boolean;
        /** 鑰匙歌曲卡片只顯示曲名和類型 */
        simple?: boolean;
    }
    let { song, completed = false, showGain = false, simple = false }: Props = $props();
    const deg = tilt();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="square-song-card deg{deg} {song.difficulty ? 'difficulty-' + difficultyClass(song.difficulty) : ''}"
    class:completed onclick={() => openSongDetail(song)}>
    <img src={song.image} class="square-song-image" alt={song.title}>
    <div class="song-overlay"></div>
    <div class="square-song-info-block">
        <div class="song-content text-shadow-black square-song-title">{song.title}</div>
        {#if simple}
            <div class="song-content text-shadow-black square-song-inner-level">{song.type.toUpperCase()}</div>
        {:else}
            <div class="song-content text-shadow-black square-song-inner-level">{song.internalLevel ? Number(song.internalLevel).toFixed(1) : ''} | {song.type.toUpperCase()}</div>
            <div class="song-content text-shadow-black square-song-score">{song.score}</div>
        {/if}
        {#if completed}<div class="completion-check"><b>✓</b></div>{/if}
        {#if showGain}
            <div class="rating-gain-info text-shadow-black">{song.targetRating ? `${song.targetRating}(${song.ratingGain})` : ''}</div>
        {/if}
        <div class="card-decoration"></div>
    </div>
</div>
