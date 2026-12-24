/**
 * golden-fetch.json 是原本的 fetch_data.js 在同一個假網站上送出的訊息。
 */
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { run, type Env } from '../src/fetcher/tasks';
import golden from './golden-fetch.json';
// @ts-expect-error 純 JS 模組
import { jsonFor, page, SCENARIOS } from './mockSite.mjs';

const fetchRun = async (url: string, broken: (url: string) => boolean = () => false) => {
    const messages: any[] = [];
    const parse = (u: string) => new new JSDOM('', { url }).window.DOMParser().parseFromString(page(u), 'text/html');
    const env: Env = {
        url: new URL(url),
        document: new JSDOM(url.endsWith('/record/') ? page(url) : '', { url }).window.document,
        siteBase: 'https://site.test/mai-tools/',
        css: 'modern',
        fetchDoc: async u => {
            if (broken(u)) throw new Error('boom');
            return parse(u);
        },
        fetchJson: async u => jsonFor(u),
        open: async p => {
            messages.push({ open: p });
            return m => messages.push(JSON.parse(JSON.stringify(m)));
        },
        delay: async () => {}
    };
    await run(env);
    return messages;
};

/** 依訊息種類整理，不比較先後順序 */
const byType = (messages: any[]) => Object.fromEntries(messages.map(m => [
    m.open ? 'open' : m.type + (m.type === 'difficulty' ? ':' + m.payload : ''), m.open ?? m.payload ?? null
]));

describe('和原本的抓取器送出相同資料', () => {
    for (const [name, url] of Object.entries(SCENARIOS as Record<string, string>)) {
        it(name, async () => {
            const expected = byType((golden as Record<string, any[]>)[name]);
            const actual = byType(await fetchRun(url));
            // 刻意的修正：只出現在 R值表的歌，版本名稱現在和其他歌一樣會轉換
            for (const song of expected.result?.songs ?? []) {
                if (song.title === 'Gone Song') {
                    song.versionInternational = song.versionInternational
                        .replace('maimaiでらっくす', 'でらっくす').replace('Splash', 'スプラッシュ');
                }
            }
            // 刻意的修正：收藏品頁現在也會先送 init，讓畫面顯示「連線中」
            if (name === 'collection') delete actual.init;
            expect(actual).toEqual(expected);
        });
    }
});

describe('部分頁面讀取失敗', () => {
    it('其他資料照常送出並附上警告', async () => {
        const messages = byType(await fetchRun(SCENARIOS.home, u => u.includes('circle') || u.includes('diff=2')));
        expect(messages.result.songs.filter((s: any) => s.difficulty === 'expert' && s.title !== 'Gone Song')).toHaveLength(0);
        expect(messages.result.songs.length).toBeGreaterThan(0);
        expect(messages.result.circle).toEqual({});
        expect(messages.warning).toHaveLength(2);
    });

    it('完全抓不到成績時回報錯誤', async () => {
        const messages = byType(await fetchRun(SCENARIOS.home, u => u.includes('musicGenre')));
        expect(messages.error).toContain('沒有抓到任何成績');
        expect(messages.result).toBeUndefined();
    });

    it('沒有資料的門會回報', async () => {
        const messages = byType(await fetchRun('https://maimaidx-eng.com/maimai-mobile/map/kaleidxScopeDetail/?gate=8'));
        expect(messages.error).toBe('這個門還沒有資料');
    });
});
