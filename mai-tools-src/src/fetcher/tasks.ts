/** 依照目前所在的 maimai-net 頁面決定要抓什麼。網路與視窗都由外面注入。 */
import type { Message } from '../protocol';
import * as parse from './parse';

export interface Env {
    /** 目前所在頁面 */
    url: URL;
    document: Document;
    siteBase: string;
    css: string | null;
    fetchDoc: (url: string) => Promise<Document>;
    fetchJson: (url: string) => Promise<any>;
    open: (page: string) => Promise<(message: Message) => void>;
    delay: (ms: number) => Promise<void>;
}

const DIFFICULTIES = ['basic', 'advanced', 'expert', 'master', 'remaster'];
const SONG_DATA = 'https://dp4p6x0xfi5o9.cloudfront.net/maimai';
const SPECIAL_NAMES: Record<string, 'ayo' | 'axun'> = { '†Ａｙｏｏｏω†': 'ayo', 'ＸＵ☆Ａ　': 'axun' };

/** 最多同時 5 個請求；單一項目失敗不影響其他項目 */
const pool = async <T, R>(env: Env, items: T[], work: (item: T) => Promise<R>): Promise<{ results: R[]; failed: number }> => {
    const results: (R | undefined)[] = new Array(items.length);
    let next = 0;
    let failed = 0;
    await Promise.all(Array.from({ length: Math.min(5, items.length) }, async () => {
        while (next < items.length) {
            const i = next++;
            try {
                results[i] = await work(items[i]);
            } catch (e) {
                console.error(e);
                failed++;
            }
            await env.delay(300);
        }
    }));
    return { results: results.filter(r => r !== undefined) as R[], failed };
};

/** 選用區塊：失敗時記下警告並用預設值繼續 */
const section = async <T>(warnings: string[], name: string, fallback: T, work: () => Promise<T>): Promise<T> => {
    try {
        return await work();
    } catch (e) {
        console.error(e);
        warnings.push(`${name}讀取失敗：${(e as Error).message}`);
        return fallback;
    }
};

const sheetLookup = async (env: Env) => {
    const data = await env.fetchJson(`${SONG_DATA}/data.json`);
    return (title: string, type: string, difficulty: string) => {
        const song = data.songs.find((s: any) => s.songId === title);
        const sheet = song?.sheets.find((s: any) => s.type === type && s.difficulty === difficulty);
        const level = sheet?.internalLevel ?? sheet?.internalLevelValue;
        return {
            internalLevel: (typeof level === 'string' ? parseFloat(level) : level ?? null) as number | null,
            image: `${SONG_DATA}/img/cover/${song?.imageName}`,
            versionJapan: sheet?.version as string | undefined
        };
    };
};

const versionLookup = async (env: Env) => {
    const songVersions = await env.fetchJson(`${env.siteBase}json/song_version_intl.json`);
    const versions = await env.fetchJson(`${env.siteBase}json/version.json`);
    const latest: string = versions.at(-1).versionName;
    // 找不到時視為最新版本，名稱轉成站上顯示的寫法
    return (title: string, type: string): string =>
        (songVersions[`${title}__${type}`] ?? latest)
            .replace('maimaiでらっくす', 'でらっくす')
            .replace('Splash', 'スプラッシュ');
};

const playerData = async (env: Env, friendIdx: string) => {
    const at = (path: string) => `${env.url.origin}/maimai-mobile/${path}`;
    const send = await env.open('index.html');
    if (env.url.origin === 'https://maimaidx.jp') send({ type: 'jp', payload: true });
    send({ type: 'init', payload: env.css });

    const warnings: string[] = [];
    const sheetOf = await sheetLookup(env);
    const versionOf = await versionLookup(env);

    const profile = parse.parseProfile(await env.fetchDoc(
        at(friendIdx ? `friend/friendDetail/?idx=${friendIdx}` : 'home/')));
    const id = friendIdx || await section(warnings, '好友代碼', '', async () =>
        parse.parseFriendCode(await env.fetchDoc(at('friend/userFriendCode/'))));
    const userInfo = { ...profile, id };
    if (!friendIdx && SPECIAL_NAMES[userInfo.name]) send({ type: 'special', payload: SPECIAL_NAMES[userInfo.name] });

    const songs: any[] = [];
    const addSong = (song: { title: string; type: string; difficulty: string; score: string }, flags?: object) => {
        songs.push({
            type: song.type,
            title: song.title,
            score: song.score,
            difficulty: song.difficulty,
            versionInternational: versionOf(song.title, song.type),
            ...sheetOf(song.title, song.type, song.difficulty),
            ...flags
        });
    };

    for (const [i, difficulty] of DIFFICULTIES.entries()) {
        send({ type: 'difficulty', payload: difficulty });
        const rows = await section(warnings, `${difficulty} 成績`, [], async () => {
            const path = friendIdx
                ? `friend/friendGenreVs/battleStart/?genre=99&diff=${i}&idx=${friendIdx}`
                : `record/musicGenre/search/?genre=99&diff=${i}`;
            const doc = await env.fetchDoc(at(path));
            return friendIdx ? parse.parseFriendScores(doc) : parse.parseOwnScores(doc);
        });
        for (const { flags, ...song } of rows) addSong({ ...song, difficulty }, flags);
    }
    if (songs.length === 0) throw new Error(['沒有抓到任何成績，請重新登入 maimai-net 後再試', ...warnings].join('\n'));

    if (friendIdx) {
        if (warnings.length) send({ type: 'warning', payload: warnings });
        send({ type: 'result-friend', payload: { userInfo, songs } });
        return;
    }

    // R值表中有、但清單裡沒有的歌
    await section(warnings, 'R值對象曲', null, async () => {
        for (const target of parse.parseRatingTargets(await env.fetchDoc(at('home/ratingTargetMusic/')))) {
            const known = songs.some(s => s.title === target.title && s.type === target.type && s.difficulty === target.difficulty);
            if (!known) addSong(target);
        }
        return null;
    });

    send({ type: 'course', payload: null });
    const course = await section(warnings, '段位認定', [] as { type: string; courseRecord: unknown[] }[], async () => {
        const groups = parse.parseCourseIndex(await env.fetchDoc(at('record/course/')));
        const result = [];
        for (const { type, ids } of groups) {
            const courseRecord = [];
            for (const idx of ids) {
                courseRecord.push(parse.parseCourseDetail(await env.fetchDoc(at(`record/courseDetail/?idx=${idx}`))));
            }
            result.push({ type, courseRecord });
        }
        return result;
    });

    send({ type: 'circle', payload: null });
    const circle = await section(warnings, 'Circle', {} as object, async () => parse.parseCircle(
        await env.fetchDoc(at('circle/')),
        await env.fetchDoc(at('circle/circleRanking/')),
        await env.fetchDoc(at('circle/circleMember/'))
    ));

    send({ type: 'result', payload: { userInfo, songs, course, circle } });

    // 歷史 R 值要逐筆抓，比較久，所以放在最後
    await section(warnings, '歷史R值', null, async () => {
        const ids = parse.parsePlaylogIds(await env.fetchDoc(at('record/')));
        const { results, failed } = await pool(env, ids, async idx =>
            parse.parseHistoryEntry(await env.fetchDoc(at(`record/playlogDetail/?idx=${idx}`))));
        if (failed) warnings.push(`歷史R值有 ${failed} 筆讀取失敗`);
        const unique = new Map();
        for (const entry of [...results].reverse()) {
            if (!unique.has(entry.rating)) unique.set(entry.rating, entry);
        }
        send({ type: 'ratingHistory', payload: [...unique.values()] });
        return null;
    });
    if (warnings.length) send({ type: 'warning', payload: warnings });
};

/** 有提供資料的萬花筒之門；map 是發現條件所在的地圖 */
const GATES: Record<number, { map: string | null; keys?: 'progress' | 'list' | 'gates' | 'single' }> = {
    1: { map: 'スカイストリートちほー6', keys: 'progress' },
    2: { map: '天界ちほー8', keys: 'list' },
    3: { map: 'BLACK ROSEちほー10', keys: 'list' },
    4: { map: 'メトロポリスちほー9', keys: 'progress' },
    5: { map: 'なないろちほー', keys: 'list' },
    6: { map: 'ドラゴンちほー4', keys: 'progress' },
    7: { map: '7sRefちほー4', keys: 'gates' },
    9: { map: null },
    10: { map: null, keys: 'single' }
};

const gate = async (env: Env) => {
    const at = (path: string) => `${env.url.origin}/maimai-mobile/${path}`;
    const no = Number(env.url.searchParams.get('gate'));
    const send = await env.open('gate.html');
    send({ type: 'init', payload: null });
    const config = GATES[no];
    if (!config) throw new Error('這個門還沒有資料');

    const detail = (n: number) => env.fetchDoc(at(`map/kaleidxScopeDetail/?gate=${n}`));
    const warnings: string[] = [];
    const gateDoc = await detail(no);
    const mapDoc = config.map === null ? gateDoc : await env.fetchDoc(at('map/'));
    const result: any = parse.parseGateStatus(gateDoc, mapDoc, config.map);

    if (config.keys === 'progress' || config.keys === 'list') {
        const songs: any[] = (await env.fetchJson(`${env.siteBase}json/gate.json`))[`gate${no}`];
        if (config.keys === 'list') {
            result.keySongs = songs;
        } else {
            const isJp = env.url.hostname === 'maimaidx.jp';
            const { results, failed } = await pool(env, songs, async song => ({
                title: song.title,
                songLastPlayedDate: parse.parseLastPlayed(await env.fetchDoc(
                    at(`record/musicDetail/?idx=${isJp ? song.idxJp : song.idxIntl}`))),
                type: song.type
            }));
            result.keySongs = results;
            if (failed) warnings.push(`有 ${failed} 首鑰匙歌曲讀取失敗`);
        }
    } else if (config.keys === 'gates') {
        result.key = [];
        for (let i = 1; i <= 6; i++) result.key.push(parse.parseGateKey(await detail(i)));
    } else if (config.keys === 'single') {
        result.key = parse.parseGateKey(await detail(7));
    }

    if (env.url.origin === 'https://maimaidx.jp') result.domain = 'jp';
    if (warnings.length) send({ type: 'warning', payload: warnings });
    send({ type: `gate${no}`, payload: result });
};

const record = async (env: Env) => {
    const send = await env.open('record.html');
    send({ type: 'init', payload: null });
    const sheetOf = await sheetLookup(env);
    const ids = parse.parsePlaylogIds(env.document).map((idx, i) => ({ idx, no: i + 1 }));
    const { results, failed } = await pool(env, ids, async ({ idx, no }) => {
        const doc = await env.fetchDoc(`${env.url.origin}/maimai-mobile/record/playlogDetail/?idx=${idx}`);
        const { levelText, ...detail } = parse.parseRecordDetail(doc);
        return { no, ...detail, internalLevel: sheetOf(detail.title, detail.type, detail.difficulty).internalLevel ?? levelText };
    });
    if (failed) send({ type: 'warning', payload: [`有 ${failed} 筆紀錄讀取失敗`] });
    send({ type: 'record', payload: results });
};

const classData = async (env: Env) => {
    const send = await env.open('player_data.html');
    send({ type: 'init', payload: null });
    const doc = await env.fetchDoc(`${env.url.origin}/maimai-mobile/playerData/`);
    send({ type: 'playerData', payload: parse.parseClassData(doc) });
};

const collection = async (env: Env) => {
    const send = await env.open('collection.html');
    send({ type: 'init', payload: null });
    const get = (path: string) => env.fetchDoc(`${env.url.origin}/maimai-mobile/${path}`);
    send({
        type: 'collection',
        payload: parse.parseCollection({
            collection: await get('collection/'),
            nameplate: await get('collection/nameplate'),
            frame: await get('collection/frame'),
            character: await get('collection/character'),
            home: await get('home'),
            // 玩家在 maimai-net 設定的顯示項目(R值/段位/Class)
            option: await get('home/userOption/updateUserOption/'),
            circle: await get('circle/')
        })
    });
};

const route = (env: Env): (() => Promise<void>) | null => {
    const path = env.url.pathname.replace('/maimai-mobile/', '');
    if (path === 'home/') return () => playerData(env, '');
    if (path === 'friend/friendDetail/') return () => playerData(env, env.url.searchParams.get('idx') ?? '');
    if (path === 'map/kaleidxScopeDetail/') return () => gate(env);
    if (path === 'record/') return () => record(env);
    if (path === 'playerData/') return () => classData(env);
    if (/^collection\/((nameplate|frame|trophy|character|editCharacter|partner)\/)?$/.test(path)) return () => collection(env);
    return null;
};

export const run = async (env: Env): Promise<boolean> => {
    let send: ((message: Message) => void) | undefined;
    const task = route({ ...env, open: async page => (send = await env.open(page)) });
    if (!task) return false;
    try {
        await task();
    } catch (e) {
        console.error(e);
        send?.({ type: 'error', payload: (e as Error).message });
    }
    return true;
};
