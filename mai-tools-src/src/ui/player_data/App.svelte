<script lang="ts">
    import { CLASSES, requiredBattles } from '../../core/classCalc';
    import { classText } from '../../core/profile';
    import { connect } from '../shared/connection.svelte';
    import Divider from '../shared/Divider.svelte';
    import Footer from '../shared/Footer.svelte';
    import Status from '../shared/Status.svelte';

    let player = $state.raw<{ html: string; text: string; point: string } | null>(null);
    let target = $state('');

    const current = $derived(player ? classText(player.text)! : '');
    const targets = $derived(player ? CLASSES.slice(CLASSES.findIndex(c => c.name === current) + 1) : []);
    const result = $derived(player && target ? requiredBattles(current, Number(player.point), target) : null);

    const status = connect(
        '如果看到這行字超過5秒，代表資料沒傳成功，請回maimai-net重整後再試一次',
        '連線中，請勿關閉maimai-net...',
        message => {
            if (message.type !== 'playerData') return;
            player = message.payload;
            target = targets[0]?.name ?? '';
        }
    );
    const HEADERS = ['階級', '所需最短場數', '起始CP', '總需CP', '打贏上位', '打贏同位', '打贏下位', '打輸上位', '打輸同位', '打輸下位'];
</script>

<div class="main mb-5">
    <h3 class="text-center">Class計算機</h3>
    <Status error={status.error} warnings={status.warnings} />
    {#if !player && !status.error}
        <Divider title={status.message} />
    {/if}
    <div id="result-container" class="my-4" class:d-none={!player}>
        <div id="classHTML" class="d-flex justify-content-center">{@html player?.html ?? ''}</div>
        <div>
            <div class="col-12 d-flex justify-content-center mb-3">
                <label>目標 Class：<br />
                    <select id="targetClass" bind:value={target}>
                        {#each targets as cls}<option value={cls.name}>{cls.name}</option>{/each}
                    </select>
                </label>
            </div>
            <div class="col-12 d-flex justify-content-center">
                <div id="requiredBattles">
                    {#if result}
                        <table class="text-center">
                            <tbody>
                                <tr>{#each HEADERS as h}<th>{h}</th>{/each}</tr>
                                {#each result.rows as { cls, battles, startText }}
                                    <tr class="color_{cls.group}">
                                        <td>{cls.name}</td><td>{battles}場</td><td>{startText}</td><td>{cls.required}分</td>
                                        <td>+{cls.win.up}分</td><td>+{cls.win.same}分</td><td>+{cls.win.down}分</td>
                                        <td>-{cls.lose.up}分</td><td>-{cls.lose.same}分</td><td>-{cls.lose.down}分</td>
                                    </tr>
                                {/each}
                                <tr class="color_result"><td colspan="10"><b>＞到達目標階級{target}為止總共需打贏{result.normal}場上位，並打贏{result.boss}場BOSS戰＜<br /></b></td></tr>
                            </tbody>
                        </table>
                        <p>※B階級不用打Boss戰</p>
                    {/if}
                </div>
            </div>
        </div>
    </div>
</div>
<Footer />
