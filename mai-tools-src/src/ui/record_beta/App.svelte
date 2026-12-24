<script lang="ts">
    import { listen } from '../../protocol';
    import type { PlayRecord } from '../record/record';

    let records = $state.raw<PlayRecord[]>([]);
    let selected = $state<number[]>([]);
    let detailed = $state(true);
    let collapsed = $state(false);

    listen(message => {
        if (message.type === 'record') records = message.payload;
    });

    const TYPES = ['tap', 'hold', 'slide', 'touch', 'break'];
    const COLUMNS = [
        ['critical_perfect', 'CRITICAL', 'cp', '#f39c12'], ['perfect', 'PERFECT', 'p', '#f1c40f'],
        ['great', 'GREAT', 'gr', '#ff6ffd'], ['good', 'GOOD', 'gd', '#2ecc71'], ['miss', 'MISS', 'ms', '#e74c3c']
    ] as const;

    const shown = $derived(records.filter(r => selected.includes(r.no)));

    /** 詳細模式逐類型列出，否則只列總和；沒有 touch 音符時留白 */
    const rows = (r: PlayRecord): { label: string; values: (string | number)[] | null }[] => {
        if (!detailed) {
            return [{ label: 'TOTAL', values: COLUMNS.map(([key]) =>
                TYPES.reduce((sum, t) => sum + (parseInt(r.notes[t][key]) || 0), 0)) }];
        }
        return TYPES.map(type => {
            const values = COLUMNS.map(([key]) => r.notes[type][key]);
            const blank = type === 'touch' && values.every(v => Number(v) === 0);
            return { label: type.toUpperCase(), values: blank ? null : values };
        });
    };
</script>

<div class="main">
    <button id="btn-expand" style:display={collapsed ? 'block' : undefined} onclick={() => collapsed = false}>&gt;</button>
    <nav class="side-panel" class:collapsed id="side-panel">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <span id="nav-title">最近遊玩曲目</span>
        </div>
        <div class="controls">
            <button id="btn-all" class="secondary-btn" onclick={() => selected = records.map(r => r.no)}>全選</button>
            <button id="btn-clear" class="secondary-btn" onclick={() => selected = []}>清空選擇</button>
            <button id="btn-collapse" class="secondary-btn" onclick={() => collapsed = true}>隱藏側板</button>
        </div>
        <ul id="song-list">
            {#each records as item (item.no)}
                <li class="song-item-wrapper">
                    <input type="checkbox" id="song-chk-{item.no}" class="song-checkbox-hidden" value={item.no} bind:group={selected}>
                    <label for="song-chk-{item.no}" class="song-label">
                        <span class="label-status"></span>
                        <span class="label-title">{item.title}</span>
                        <span class="label-level">({item.internalLevel})</span>
                    </label>
                </li>
            {/each}
        </ul>
    </nav>
    <div style="flex-direction: column; width: 100%;">
        <span id="body-title">曲目成績</span>
        <span id="body-subtitle">Records</span>

        <!-- From Uiverse.io by Bodyhc -->
        <span class="checkbox-wrapper-35 p-0">
            <input value="private" name="switch" id="toggle-notes-switch" type="checkbox" class="switch" bind:checked={detailed}>
            <label for="toggle-notes-switch" style="width: fit-content;">
                <span class="switch-x-text"></span>
                <span class="switch-x-toggletext">
                    <span class="switch-x-unchecked"><span class="switch-x-hiddenlabel">Unchecked: </span>隱藏詳細資料</span>
                    <span class="switch-x-checked"><span class="switch-x-hiddenlabel">Checked: </span>顯示詳細資料</span>
                </span>
            </label>
        </span>

        <main id="display-board" class:hide-notes={!detailed}>
            {#each shown as item (item.no)}
                <div class="card {item.difficulty}">
                    <div class="card-header">
                        <img class="card-image" src={item.image} alt="">
                        <div style="flex: 1; overflow: hidden;">
                            <div class="card-title">{item.title}</div>
                            <div class="meta-info">
                                <span class="badge diff-{item.difficulty}">{item.difficulty.toUpperCase()}</span>
                                <span class="badge level">{item.internalLevel}</span>
                            </div>
                            {#if detailed}
                                <span class="card-score">{item.score}</span>{#if item.score_new_record}<span class="new-record">New Record!</span>{/if}
                            {:else}
                                <div class="card-score">{item.score}</div>
                            {/if}
                        </div>
                    </div>
                    <div class="card-body">
                        <table class="note-table">
                            <thead>
                                <tr><th></th>{#each COLUMNS as [, label, cls]}<th class="note-header {cls}">{label}</th>{/each}</tr>
                            </thead>
                            <tbody>
                                {#each rows(item) as row}
                                    <tr>
                                        <td class="row-label">{row.label}</td>
                                        {#each COLUMNS as [, , , color], i}
                                            {#if row.values}
                                                <td style={Number(row.values[i]) > 0 ? `color:${color}; font-weight:bold` : 'color:#ccc'}>{row.values[i] || '0'}</td>
                                            {:else}
                                                <td></td>
                                            {/if}
                                        {/each}
                                    </tr>
                                {/each}
                            </tbody>
                        </table>
                    </div>
                    <div class="card-bottom-info">
                        <span>FAST <b style="color:#34a3ff">{item.fast}</b></span>
                        <span>LATE <b style="color:#ff5b5b">{item.late}</b></span>
                        <span>Rating <b style="color:#ffffe0">{item.rating}</b></span>
                    </div>
                </div>
            {:else}
                <div style="color:#999">{records.length ? '請由左側選取曲目' : '請從左側選擇曲目進行並排比較'}</div>
            {/each}
        </main>
    </div>
</div>
