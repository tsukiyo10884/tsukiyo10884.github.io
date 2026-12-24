<script lang="ts">
    import { JUDGES, type PlayRecord } from '../record/record';

    let { record, types, slips, open, toggle }: {
        record: PlayRecord; types: string[]; slips: number[][]; open: boolean; toggle: () => void;
    } = $props();

    const fast = $derived(Number(record.fast) || 0);
    const late = $derived(Number(record.late) || 0);
    const share = $derived(fast + late ? fast / (fast + late) * 100 : 50);
    const COLUMNS = [['critical_perfect', 'CRITICAL'], ['perfect', 'PERFECT'], ['great', 'GREAT'], ['good', 'GOOD'], ['miss', 'MISS']] as const;
</script>

<button class="run" class:open onclick={toggle} aria-expanded={open}>
    <span class="mute">{record.date.slice(5)}<br><small>{record.track}</small></span>
    <span class="score">{record.score}{#if record.score_new_record}<em>NEW</em>{/if}</span>
    <div class="types" style:--n={types.length}>
        {#each slips as counts, i}
            <span class="cell" title="{types[i].toUpperCase()}　Great {counts[0]} / Good {counts[1]} / Miss {counts[2]}">
                {#each JUDGES as judge, j}{#if j}<b>/</b>{/if}<i class={judge.key} class:zero={!counts[j]}>{counts[j]}</i>{/each}
            </span>
        {/each}
    </div>
    <div>
        <span class="mute">{record.fast} / {record.late}</span>
        <div class="fastlate"><i style:width="{share}%"></i><i style:width="{100 - share}%"></i></div>
    </div>
</button>

{#if open}
    <div class="detail">
        <table>
            <thead><tr><th></th>{#each COLUMNS as [key, label]}<th class={key}>{label}</th>{/each}</tr></thead>
            <tbody>
                {#each types as type}
                    <tr><th>{type.toUpperCase()}</th>{#each COLUMNS as [key]}<td>{record.notes[type][key]}</td>{/each}</tr>
                {/each}
            </tbody>
        </table>
        <dl>
            <div><dt>DX SCORE</dt><dd>{record.dx_score}</dd></div>
            <div><dt>MAX COMBO</dt><dd>{record.max_combo}</dd></div>
            <div><dt>RATING</dt><dd>{record.rating} {record.rating_plus}</dd></div>
        </dl>
    </div>
{/if}
