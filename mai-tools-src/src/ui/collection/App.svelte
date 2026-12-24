<script lang="ts">
    import { DISP_RATE, memberStyle } from '../../core/collection';
    import { connect } from '../shared/connection.svelte';
    import Divider from '../shared/Divider.svelte';
    import Footer from '../shared/Footer.svelte';
    import Status from '../shared/Status.svelte';

    let data = $state.raw<any>(null);
    let visible = $state({ rating: true, class: true, course: true, circle: true, members: true });

    const status = connect(
        '如果看到這行字超過10秒，代表資料沒傳成功，請回maimai-net重整後再試一次',
        '連線中，請勿關閉maimai-net...',
        message => {
            if (message.type !== 'collection') return;
            data = message.payload;
            const shown = DISP_RATE[data.dispRate];
            if (shown) {
                for (const key of ['rating', 'course', 'class'] as const) visible[key] = shown.includes(key);
            }
        }
    );

    const image = (name: string) => `./img/collection/${name}.webp`;
    const level = (i: number) => data?.charactersLevel[i] ?? { lv: '', reborn: '' };
    const style = (i: number) => data ? memberStyle(level(i)) : undefined;
    const notReborn = (i: number) => data && !(Number(level(i).reborn) > 0) ? 'none' : undefined;
    const LABELS = [['rating', '顯示R值'], ['class', '顯示Class'], ['course', '顯示段位'], ['circle', '顯示Circle'], ['members', '顯示旅伴']] as const;
</script>

<div class="main mb-5">
    <Status error={status.error} warnings={status.warnings} />
    <div id="result-container">
        {#if !data}
            <div id="tmp">
                {#if !status.error}<Divider title={status.message} />{/if}
            </div>
        {/if}
        <div id="collection" class:d-none={!data}>
            <div id="div-template"><img id="template" src="./img/collection/template.webp" alt="" /></div>
            <div id="div-icon"><img id="icon" src={data?.icon} alt="" /></div>
            <div id="div-rating" class:d-none={!visible.rating}>
                <img id="rating-base" src={data?.ratingBase} alt="">
                <span id="rating">{data?.rating}</span>
            </div>
            <div id="div-name"><div id="user-name">{data?.name}</div></div>
            <div id="div-trophy">
                <div id="user-trophy-block" class="{data?.trophyBlock ?? ''} {data ? 'trophy_block p_3 t_c f_0' : ''}">
                    <div class="trophy-inner-block"><span id="user-trophy">{data?.trophy}</span></div>
                </div>
            </div>
            <div id="div-class" class:d-none={!visible.class}><img id="class" src={data?.classRank} alt="" /></div>
            <div id="div-course" class:d-none={!visible.course}><img id="course" src={data?.courseRank} alt="" /></div>
            <div id="div-nameplate"><img id="nameplate" src={data?.nameplate} alt="" /></div>
            <div id="div-frame"><img id="frame" src={data?.frame} alt="" /></div>
            <div id="div-circle" class:d-none={!visible.circle}>
                <img id="circle-bg" src={data?.circleImg} alt="" />
                <img id="circle-pre" src="./img/collection/circle_pre.webp" alt="">
                <span id="circle-name">{data?.circleName}</span>
            </div>
            <div id="div-members" class:d-none={!visible.members}>
                <div id="div-leader">
                    <img id="leader" src={data?.characters[0]} width="183" alt="" />
                    <img id="leader-bar" src={style(0) ? image(`member_${style(0)}_bar`) : ''} alt="" />
                    <span class="level" id="leader-level">{level(0).lv}</span>
                    <img id="leader-reborn" src="./img/collection/member_bar_reborn.webp" alt="" style:display={notReborn(0)} />
                </div>
                {#each [1, 2, 3, 4] as i}
                    <div id="div-member{i + 1}">
                        <img id="member{i + 1}" src={data?.characters[i]} alt="" />
                        <img id="member{i + 1}-bg" src={style(i) ? image(`member_${style(i)}_bg`) : ''} alt="" />
                        <img id="member{i + 1}-layout" src={style(i) ? image(`member_${style(i)}_layout`) : ''} alt="" />
                        <span class="level" id="member{i + 1}-level">{level(i).lv}</span>
                        <img class="reborn" id="member{i + 1}-reborn" src="./img/collection/member_layout_reborn.webp" alt=""
                            style:display={notReborn(i)} />
                    </div>
                {/each}
            </div>
        </div>
        <div id="filters" class="d-flex justify-content-center mb-3">
            {#each LABELS as [key, label]}
                <input type="checkbox" id="btn-{key}" class="ms-2" bind:checked={visible[key]}>
                <label for="btn-{key}">{label}</label>
            {/each}
        </div>
        ※僅供參考，位置一定有誤差，旅伴的星數是模板不會變
    </div>
</div>
<Footer />
