<script lang="ts">
    import { onMount } from 'svelte';
    import type { UserData } from '../../core/types';
    import { listen, type Message } from '../../protocol';
    import { nextTheme, setTheme } from '../shared/theme';
    import Flies from './Flies.svelte';
    import { uploadHistory } from './history';
    import { store, type View } from './store.svelte';
    import UserInfo from './UserInfo.svelte';
    import Course from './views/Course.svelte';
    import { course } from './views/courseState.svelte';
    import Level from './views/Level.svelte';
    import { applyLevel, resetLevel } from './views/levelState.svelte';
    import Overview from './views/Overview.svelte';
    import Plate from './views/Plate.svelte';
    import { plate } from './views/plateState.svelte';
    import Rating from './views/Rating.svelte';
    import Suggestion from './views/Suggestion.svelte';
    import { suggestion } from './views/suggestionState.svelte';

    let theme = $state('default');
    let loading = $state(false);
    let toast = $state<{ text: string; color: string } | null>(null);
    let fileInput = $state<HTMLInputElement>()!;
    let flies = $state<number[]>([]);
    let flyId = 0;
    let profileClicks = 0;

    const BUTTONS: [View, string][] = [
        ['rating', 'R値入選曲'], ['suggestion', 'R値候選曲'], ['plate', '名牌板進度'], ['level', '等級進度'], ['course', '段位認定']
    ];

    const show = (view: View) => {
        suggestion.selected = null;
        plate.version = null;
        plate.type = null;
        course.type = null;
        if (view === 'level') resetLevel(store.top.map(s => s.internalLevel!));
        store.show(view);
    };

    const notify = (text: string, color = '#d4edda') => {
        toast = { text, color };
        setTimeout(() => toast = null, 2500);
    };

    const load = (data: UserData) => {
        show('none');
        store.load(data);
    };

    const handle = (message: Message) => {
        switch (message.type) {
            case 'init':
                store.importHidden = true;
                store.status = '取得成績中，請勿關閉maimai-net';
                if (message.payload) theme = setTheme(message.payload);
                break;
            case 'difficulty':
                store.importHidden = true;
                store.status = `取得成績中(${message.payload})，請勿關閉maimai-net`;
                break;
            case 'course': store.status = '取得成績中(段位認定)，請勿關閉maimai-net'; break;
            case 'circle': store.status = '取得Circle資料中，請勿關閉maimai-net'; break;
            case 'result': load(message.payload); break;
            case 'result-friend': store.isFriend = true; load(message.payload); break;
            case 'jp': if (message.payload) store.region = 'jp'; break;
            case 'special': store.greeting = message.payload === 'ayo' ? '啊你的星神、祭白雪熊將呢' : '你的超怪呢'; break;
            case 'ratingHistory':
                if (store.data) store.data = { ...store.data, ratingHistory: message.payload };
                break;
            case 'warning': store.problems = [...store.problems, ...message.payload]; break;
            case 'error': store.status = ''; store.problems = [...store.problems, message.payload]; break;
        }
    };

    onMount(() => {
        // 版本資料讀完才開始收訊息
        store.init().then(() => listen(handle));
    });

    const importFile = async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (file.type !== 'application/json') return alert('請上傳JSON格式的檔案');
        try {
            const data = JSON.parse(await file.text());
            if (!Array.isArray(data.songs) || !data.userInfo) throw new Error('缺少成績或玩家資料');
            store.importHidden = true;
            load(data);
        } catch (e) {
            alert('匯入失敗：' + (e as Error).message);
        }
    };

    const exportFile = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(store.exportData(), null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `maimai-data-${store.data!.userInfo.name}-${new Date().toLocaleString().replace(/[/:\s]/g, '-')}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const upload = async () => {
        const data = store.data!;
        if (!data.ratingHistory?.length) return notify('無資料可更新', '#f8d7da');
        if (!confirm('上傳後紀錄為公開資料，確定繼續嗎？')) return;
        loading = true;
        try {
            await uploadHistory(data.userInfo.id, data.ratingHistory);
            await store.load(data);
            notify('資料已更新');
        } catch (e) {
            console.error(e);
            notify('上傳失敗', '#f8d7da');
        } finally {
            loading = false;
        }
    };

    // ---- 阿瑄、阿幽專屬 ----
    const clickProfile = () => profileClicks++ === 2 && (specialButtons = true);
    let specialButtons = $state(false);
    const openSpecial = (name: 'axuan' | 'ayo') => {
        if (name === 'axuan') show('axuan');
        else {
            store.statCleared = true;
            store.greeting = '';
            flies.push(flyId++, flyId++, flyId++);
        }
        store.special = name;
        store.profileVisible = true;
    };
    const clear = () => {
        if (flies.length) {
            flies = [];
            return;
        }
        store.special = null;
        store.profileVisible = false;
        specialButtons = false;
        profileClicks = 0;
    };

    // 切換版本或篩選條件時，等級進度要套用輸入框目前的範圍
    const refilter = () => store.view === 'level' && applyLevel();

    const toggle = (key: 'completion' | 'played', value: 'done' | 'todo') => {
        store[key] = store[key] === value ? 'all' : value;
        refilter();
    };

    const friendHidden = $derived(store.isFriend);
    const showStat = $derived(!store.statCleared && !store.greeting);
</script>

<div id="decos">
    <div class="deco"></div>
    <div class="deco"></div>
    <div class="deco"></div>
</div>
<div class="main mb-5">
    <div id="info" class="row justify-content-start ms-1">
        <!-- From Uiverse.io by Bodyhc -->
        <div class="checkbox-wrapper-35 p-0">
            <input value="private" name="switch" id="version-switch" type="checkbox" class="switch"
                checked={store.region === 'jp'}
                onchange={(e) => { store.region = e.currentTarget.checked ? 'jp' : 'intl'; refilter(); }}>
            <label for="version-switch" style="width: fit-content;">
                <span class="switch-x-text">歌曲版本：</span>
                <span class="switch-x-toggletext">
                    <span class="switch-x-unchecked"><span class="switch-x-hiddenlabel">Unchecked: </span>International Ver.</span>
                    <span class="switch-x-checked"><span class="switch-x-hiddenlabel">Checked: </span>Japanese Ver.</span>
                </span>
            </label>
        </div>

        <p class="f_14 p_0" style="width: fit-content;">譜面定數： <a href="https://arcade-songs.zetaraku.dev/maimai/about/" target="_blank">arcade-songs</a></p>
        <p class="f_14 p_0" style="width: fit-content;">　|　刪除曲：
            <a href="https://maimai.fandom.com/zh/wiki/%E5%88%AA%E9%99%A4%E6%9B%B2%E4%B8%80%E8%A6%BD" target="_blank">maimai中文維基</a>
        </p>
        <p class="f_14 p_0" style="width: fit-content;">　|　rating計算方法： <a href="https://sgimera.github.io/mai_RatingAnalyzer/maidx_calc.html" target="_blank">sgimera</a></p>
        <div class="col"></div>
        <div class="col-1">
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
            <img id="palette" src="img/palette.svg" alt="切換主題" title={theme} onclick={() => theme = nextTheme()}>
        </div>
        {#if specialButtons}
            {#each [['axuan', '阿瑄專屬'], ['ayo', '阿幽專屬']] as const as [name, title]}
                <div class="special col-1 align-content-center">
                    <button {title} style="padding: 0px;" onclick={() => openSpecial(name)}>
                        <img src="./img/special/{name}_icon.webp" alt={title} style="height: 50px;">
                    </button>
                </div>
            {/each}
            <div class="special col-1 align-content-center"><button class="f_12" onclick={clear}>清空</button></div>
        {/if}
    </div>

    <div id="div-test" class="row">
        {#if !store.importHidden}
            <div class="col-2">
                <button id="btn-import" class="w-100" onclick={() => fileInput.click()}>匯入資料</button>
                <input bind:this={fileInput} id="input-file" class="d-none" type="file" onchange={importFile} />
            </div>
        {/if}
    </div>
    <div id="output">{store.status}</div>
    {#if store.problems.length}
        <div class="alert alert-warning" role="alert">
            {#each store.problems as problem}<div style="white-space: pre-line">{problem}</div>{/each}
        </div>
    {/if}

    {#if store.data}
        <div id="div-button-group" class="row align-items-center">
            {#if !friendHidden}
                <div id="self" class="row mb-2">
                    <div class="col-2"><button id="btn-overview" class="w-100" onclick={() => show('overview')}>各項統計</button></div>
                    {#if store.data.ratingHistory}
                        <div id="div-upload-rating" class="col-2"><button id="btn-upload-rating" class="w-100" onclick={upload}>R値上傳</button></div>
                    {/if}
                    <div class="col-2"><button id="btn-export" class="w-100" onclick={exportFile}>匯出資料</button></div>
                </div>
            {/if}
            <div class="row" style="height: 48px;">
                {#each BUTTONS as [view, label]}
                    {#if view !== 'course' || store.data.course}
                        <div class="col-2"><button id="btn-{view}" class="w-100" onclick={() => show(view)}>{label}</button></div>
                    {/if}
                {/each}
                {#if store.view === 'plate' || store.view === 'level'}
                    <div id="div-completion-filters" class="col-2">
                        <div class="checkbox-group">
                            <input type="checkbox" id="completed-only" class="form-check-input"
                                checked={store.completion === 'done'} onchange={() => toggle('completion', 'done')}>
                            <label for="completed-only">只顯示已達成</label>
                        </div>
                        <div class="checkbox-group">
                            <input type="checkbox" id="non-completed-only" class="form-check-input"
                                checked={store.completion === 'todo'} onchange={() => toggle('completion', 'todo')}>
                            <label for="non-completed-only">只顯示未達成</label>
                        </div>
                    </div>
                {/if}
                {#if store.view === 'suggestion' || store.view === 'axuan'}
                    <div id="div-play-filters" class="col-2">
                        <div class="checkbox-group">
                            <input type="checkbox" id="played-only" class="form-check-input"
                                checked={store.played === 'done'} onchange={() => toggle('played', 'done')}>
                            <label for="played-only">只顯示已玩過</label>
                        </div>
                        <div class="checkbox-group">
                            <input type="checkbox" id="non-played-only" class="form-check-input"
                                checked={store.played === 'todo'} onchange={() => toggle('played', 'todo')}>
                            <label for="non-played-only">只顯示未玩過</label>
                        </div>
                    </div>
                {/if}
            </div>
        </div>
    {/if}

    <div style="margin-left: -20px;">
        <div id="result-container" style="width: 955px;padding: 20px;">
            <div class="row border-bottom border-secondary">
                <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
                <div id="user-info" class="user-info col-6" class:d-none={!store.data} onclick={clickProfile}>
                    {#if store.data}
                        <UserInfo user={store.data.userInfo} hidden={store.profileVisible} />
                        {#if store.profileVisible}
                            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
                            <img id="{store.special}_profile" src="./img/special/{store.special}_profile.webp" alt=""
                                style="position: relative;z-index:99;width: 422px;" onclick={() => store.profileVisible = false}>
                        {/if}
                    {/if}
                </div>
                <div id="stat" class="col-6 row {store.special ?? ''}">
                    {#if store.greeting}
                        <div class="d-flex align-items-center"><p>{store.greeting}</p></div>
                    {:else if showStat}
                        {#key store.visit}
                            {#if store.view === 'rating'}<Rating part="stat" />
                            {:else if store.view === 'suggestion' || store.view === 'axuan'}<Suggestion part="stat" />
                            {:else if store.view === 'plate'}<Plate part="stat" />
                            {:else if store.view === 'level'}<Level part="stat" />
                            {:else if store.view === 'course'}<Course part="stat" />{/if}
                        {/key}
                    {/if}
                </div>
            </div>
            <div id="song-table" class="ms-1 mt-1">
                {#key store.visit}
                    {#if store.view === 'overview'}<Overview />
                    {:else if store.view === 'rating'}<Rating part="table" />
                    {:else if store.view === 'suggestion' || store.view === 'axuan'}<Suggestion part="table" />
                    {:else if store.view === 'plate'}<Plate part="table" />
                    {:else if store.view === 'level'}<Level part="table" />
                    {:else if store.view === 'course'}<Course part="table" />{/if}
                {/key}
            </div>
            <Flies bind:flies />
        </div>
    </div>
    <footer class="text-center">
        <hr>
        <p id="credit">
            Made by <a href="https://github.com/tsukiyo10884/" target="_blank">Tsukiyo</a>, in collaboration with <a
                href="https://www.instagram.com/mua_2110/" target="_blank">Ayo</a> and <a
                href="https://www.instagram.com/aaaaaaaaaxiuan/" target="_blank">Axuan</a>
            ; inspired by <a href="https://github.com/myjian/">Ming-yuen Jien</a>.</p>
    </footer>
    {#if loading}
        <div id="loadingOverlay" class="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex justify-content-center align-items-center" style="z-index:9999;">
            <div class="spinner-border text-light" style="width:3rem;height:3rem;" role="status"></div>
            <span class="ms-2 text-white">Loading...</span>
        </div>
    {/if}
    {#if toast}
        <div class="toast-container position-fixed top-0 end-0 p-3">
            <div class="toast show" style="background-color: {toast.color};" role="alert">
                <div class="toast-body">{toast.text}</div>
            </div>
        </div>
    {/if}
</div>
