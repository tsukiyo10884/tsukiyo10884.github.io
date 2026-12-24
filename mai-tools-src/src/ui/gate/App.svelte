<script lang="ts">
    import { connect } from '../shared/connection.svelte';
    import Divider from '../shared/Divider.svelte';
    import Footer from '../shared/Footer.svelte';
    import SquareCard from '../shared/SquareCard.svelte';
    import Status from '../shared/Status.svelte';
    import { getJson } from '../shared/util';

    const SONG_DATA = 'https://dp4p6x0xfi5o9.cloudfront.net/maimai';

    interface GateInfo {
        mapCondition?: string;
        keyCondition?: string;
        useSongType?: boolean;
        completedAfter?: { jp: string; intl: string };
        extraHTML?: string;
        bodyHTML?: string;
    }

    let view = $state.raw<{ type: string; gate: any; info: GateInfo; images: Map<string, string> } | null>(null);

    const show = async (type: string, gate: any) => {
        const info = (await getJson<Record<string, GateInfo>>('json/gate_info.json'))[type];
        let images = new Map<string, string>();
        if (info.keyCondition) {
            const data = await getJson<{ songs: { songId: string; imageName: string }[] }>(`${SONG_DATA}/data.json`);
            images = new Map(data.songs.map(s => [s.songId, `${SONG_DATA}/img/cover/${s.imageName}`]));
        }
        view = { type, gate, info, images };
    };

    const status = connect(
        '如果看到這行字超過5秒，代表資料沒傳成功，請回maimai-net重整後再試一次',
        '連線中，請勿關閉maimai-net...',
        message => {
            if (/^gate\d+$/.test(message.type)) {
                show(message.type, (message as { payload: unknown }).payload).catch(e => status.error = e.message);
            }
        }
    );

    const completed = (song: { songLastPlayedDate?: string }) => {
        const after = view!.info.completedAfter;
        return !!after && song.songLastPlayedDate! > after[view!.gate.domain === 'jp' ? 'jp' : 'intl'];
    };
</script>

<!-- 以下的 {@html} 內容來自 maimai-net(已檢查訊息來源)和本站的 gate_info.json -->
<div class="main mb-5">
    <Status error={status.error} warnings={status.warnings} />
    <div id="result-container">
        <div id="gate" class="align-items-center mb-4">
            {#if view}
                {#if view.gate.headerImg}
                    <div class="d-flex justify-content-center"><img src={view.gate.headerImg} alt="Header Image"></div>
                {/if}
                {@html view.gate.gateImgHTML ?? ''}
            {:else if !status.error}
                <Divider title={status.message} />
            {/if}
        </div>
        <div id="map" class="w-100 mb-4">
            {#if view?.info.mapCondition}
                <Divider title="Gate" />
                <div class="d-flex justify-content-center mb-4">{view.info.mapCondition}</div>
                {@html view.gate.mapHTML ?? ''}
            {/if}
        </div>
        <div id="song-table" class="ms-1 mt-1">
            {#if view?.info.keyCondition}
                <Divider title="Key" />
                <div class="mb-4 text-center">{@html view.info.keyCondition}</div>
                <div id="level-song-grid" class="square-song-grid col-12 row ms-0">
                    {#each view.gate.keySongs as song}
                        <SquareCard simple completed={completed(song)} song={{
                            title: song.title,
                            type: view.info.useSongType ? song.type : 'dx',
                            image: view.images.get(song.title) ?? ''
                        }} />
                    {/each}
                </div>
                {@html view.info.extraHTML ?? ''}
            {:else if view?.type === 'gate7'}
                <Divider title="Key" />
                <div class="mb-4 text-center">萬能鑰匙獲得條件：通關萬花筒模式的六扇門(獲得六個碎片)
                    <div id="gates-container">
                        <div id="gates" class="square-song-grid col-12 ms-0 gate7">
                            {#each view.gate.key as key}
                                <div><img src={key.gateImg} alt="">{@html key.gateAcvImgHTML ?? ''}</div>
                            {/each}
                        </div>
                    </div>
                </div>
            {:else if view?.type === 'gate9'}
                {@html view.info.bodyHTML}
            {:else if view?.type === 'gate10'}
                <Divider title="KALEIDXSCOPE(BUG)" />
                <div class="mb-4 text-center">KALEIDXSCOPE(bug狀態)發現條件：通關「PRiSM塔」
                    <div id="gates-container">
                        <div><img src={view.gate.key.gateImg} alt="">{@html view.gate.key.gateAcvImgHTML ?? ''}</div>
                    </div>
                </div>
                {@html view.info.bodyHTML}
            {/if}
        </div>
    </div>
</div>
<Footer />
