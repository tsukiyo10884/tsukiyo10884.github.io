/**
 * golden.json 是用重寫前的原始程式對 test_data.json 算出來的結果。
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Song } from '../src/core/types';
import { isAchieved, type PlateType } from '../src/core/achievements';
import { CLASSES, requiredBattles } from '../src/core/classCalc';
import { DIFFICULTIES, plateCounts, plateSongs } from '../src/core/plate';
import { ratingOf } from '../src/core/rating';
import { ratingList } from '../src/core/ratingList';
import { candidates, gainCharts, gainGroups } from '../src/core/suggestion';
import type { RatedSong, Region, UserData, VersionInfo } from '../src/core/types';
import { makeContext } from '../src/core/versions';
import golden from './golden.json';

const read = (p: string) => JSON.parse(readFileSync(new URL('../../mai-tools/json/' + p, import.meta.url), 'utf8'));
const data: UserData = read('test_data/test_data.json');
const versions: VersionInfo[] = read('version.json');
const hash = (v: unknown) => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 12);
const brief = (s: RatedSong) => [s.title, s.type, s.difficulty, s.rating];

it('rating 公式與原版一致', () => {
    const out: number[] = [];
    for (let level = 10; level <= 150; level++) {
        for (const s of golden.ratingGrid.scores) out.push(ratingOf(level / 10, (s / 10000).toFixed(4) + '%'));
    }
    expect(hash(out)).toBe(golden.ratingGrid.hash);
});

describe.each(['intl', 'jp'] as Region[])('%s', (region) => {
    const expected = golden.regions[region];
    const ctx = makeContext(versions, region, golden.today);
    const { rating_new, rating_others } = ratingList(data.songs, ctx);
    const top = [...rating_new, ...rating_others];
    const charts = gainCharts(data.songs, top, ctx);

    it('R值入選曲', () => {
        expect(ctx.currentVersion).toBe(expected.current);
        expect(rating_new.map(brief)).toEqual(expected.ratingNew);
        expect(hash(rating_others.map(brief))).toBe(expected.ratingOthers);
    });

    it('R值候選曲', () => {
        expect(hash(charts.map(c => [c.level, c.isNewVersion, c.upgrades.map(u => [u.rank, u.rating, u.gain])])))
            .toBe(expected.charts);
        expect(gainGroups(charts, true).map(g => g[0]).sort()).toEqual([...expected.groups.new].sort());
        expect(gainGroups(charts, false).map(g => g[0]).sort()).toEqual([...expected.groups.old].sort());
        for (const [key, value] of Object.entries(expected.candidates)) {
            const [rank, isNew, group] = key.split('|');
            const shown = candidates(data.songs, charts, top, ctx,
                { rank, isNewVersion: isNew === 'true', group: group === 'null' ? null : group })
                .flatMap(([, list]) => list)
                .map(s => [s.title, s.type, s.difficulty, s.targetRating, s.ratingGain]);
            expect([shown.length, hash(shown)], key).toEqual(value);
        }
    });
});

it('名牌板進度', () => {
    const ctx = makeContext(versions, 'intl', golden.today);
    const removed = read('removed_song_intl.json');
    for (const v of versions) {
        const songs = plateSongs(data.songs, v.versionName, ctx, removed, new Date(golden.today));
        const row = [songs.length, ...(['極', '将', '神', '舞舞', '覇者'] as PlateType[]).map(type => {
            const counts = plateCounts(songs, type);
            return DIFFICULTIES.map(d => `${counts[d].completed}/${counts[d].total}`).join(' ');
        })];
        expect(row, v.versionName).toEqual((golden.regions.intl.plates as Record<string, unknown>)[v.plateName + v.versionName]);
    }
});

it('等級進度的達成條件', () => {
    for (const [goal, count] of Object.entries(golden.regions.intl.levelGoals)) {
        expect(data.songs.filter(s => isAchieved(s, goal)).length, goal).toBe(count);
    }
});

it('class 計算機', () => {
    const names = CLASSES.map(c => c.name);
    const table: string[] = [];
    for (let i = 0; i < 25; i++) for (let j = i + 1; j < 26; j++) for (const cp of ['0', '7', '19']) {
        const { rows, normal, boss } = requiredBattles(names[i], Number(cp), names[j]);
        // 組出和原版相同的表格字串來比對
        let html = '<table class="text-center">';
        html += '<tr><th>階級</th><th>所需最短場數</th><th>起始CP</th><th>總需CP</th><th>打贏上位</th><th>打贏同位</th><th>打贏下位</th><th>打輸上位</th><th>打輸同位</th><th>打輸下位</th></tr>';
        html += rows.map(({ cls: c, battles, startText }) =>
            `<tr class="color_${c.group}"><td>${c.name}</td><td>${battles}場</td><td>${startText}</td><td>${c.required}分</td><td>+${c.win.up}分</td><td>+${c.win.same}分</td><td>+${c.win.down}分</td><td>-${c.lose.up}分</td><td>-${c.lose.same}分</td><td>-${c.lose.down}分</td></tr>`).join('');
        html += `<tr class="color_result"><td colspan="10"><b>＞到達目標階級${names[j]}為止總共需打贏${normal}場上位，並打贏${boss}場BOSS戰＜<br/></b></td></tr>`;
        html += '</table><p>※B階級不用打Boss戰</p>';
        table.push(html);
    }
    expect(hash(table)).toBe(golden.classes);
});

describe('刻意與舊版不同的行為', () => {
    const song = (over: Partial<Song>): Song => ({ title: 't', type: 'dx', difficulty: 'master', internalLevel: 13, score: '0', ...over } as Song);

    it('剛好等於門檻的成績算達成', () => {
        expect(isAchieved(song({ score: '100.0000%' }), 'SSS')).toBe(true);
        expect(isAchieved(song({ score: '99.9999%' }), 'SSS')).toBe(false);
    });

    it('候選曲的新舊曲判定與 R 表一致，且不會把不同譜面當成同一首', () => {
        const ctx = { region: 'intl', currentVersion: 'B', versionOrder: ['A', 'CiRCLE', 'B'] } as const;
        const context = { ...ctx, versionOrder: [...ctx.versionOrder] };
        const songs = [song({ title: 'prev', versionInternational: 'CiRCLE' }), song({ title: 'same', type: 'std', versionInternational: 'CiRCLE' })];
        const top = [{ ...song({ title: 'same', type: 'dx', versionInternational: 'CiRCLE' }), rating: 100 }];
        const charts = gainCharts(songs, top, context);
        const shown = candidates(songs, charts, top, context, { group: null, isNewVersion: true, rank: 'SSS' });
        expect(shown.flatMap(([, list]) => list).map(s => s.title).sort()).toEqual(['prev', 'same']);
    });
});
