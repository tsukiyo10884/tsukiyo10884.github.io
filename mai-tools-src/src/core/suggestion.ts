import { SCORE_THRESHOLDS } from './achievements';
import { formatLevel, groupBy, levelGroup, levelRange } from './levels';
import { ratingOf } from './rating';
import type { RatedSong, Song } from './types';
import { isNewSong, type Context } from './versions';

export interface Upgrade { rank: string; rating: number; gain: string }
export interface GainChart { level: number; isNewVersion: boolean; upgrades: Upgrade[] }
export type Candidate = Song & { targetRating: number; ratingGain: string };

/** 哪些定數打到某個成績後能讓 rating 增加 */
export const gainCharts = (songs: Song[], top: RatedSong[], ctx: Context): GainChart[] => {
    const forEra = (isNewVersion: boolean): GainChart[] => {
        const min = Math.min(...top.filter(s => isNewSong(s, ctx) === isNewVersion).map(s => s.rating));
        const levels = new Set(songs.filter(s => isNewSong(s, ctx) === isNewVersion).map(s => String(s.internalLevel)));
        return [...levels].map(Number).map(level => ({
            level,
            isNewVersion,
            upgrades: SCORE_THRESHOLDS.map(({ name, score }) => {
                const rating = ratingOf(level, score);
                const diff = rating - min;
                return { rank: name, rating, gain: diff > 0 ? '+' + diff.toFixed(0) : '+0' };
            })
        })).filter(chart => chart.upgrades.some(u => u.gain !== '+0'));
    };
    return [...forEra(true), ...forEra(false)].sort((a, b) => a.level - b.level);
};

/** 按鈕用：等級分組 -> 該組第一個 chart，由低到高 */
export const gainGroups = (charts: GainChart[], isNewVersion: boolean | null): [string, GainChart][] => {
    const own = charts.filter(c => isNewVersion === null || c.isNewVersion === isNewVersion);
    return groupBy(own, c => levelGroup(c.level))
        .map(([key, list]) => [key, list[0]] as [string, GainChart])
        .sort(([a], [b]) => parseFloat(a) - parseFloat(b));
};

/** 某個等級分組(null=全部)的候選曲，依定數分組 */
export const candidates = (
    songs: Song[], charts: GainChart[], top: RatedSong[], ctx: Context,
    options: { group: string | null; isNewVersion: boolean | null; rank: string }
): [string, Candidate[]][] => {
    const { group, isNewVersion, rank } = options;
    const chart = group === null ? null : charts.find(c =>
        levelGroup(c.level) === group && (isNewVersion === null || c.isNewVersion === isNewVersion));
    if (group !== null && !chart) return [];

    const levels = charts.map(c => c.level);
    const { min, max } = chart ? levelRange(chart.level) : { min: Math.min(...levels), max: Math.max(...levels) };

    const inRange = songs
        .filter(s => isNewVersion === null || isNewSong(s, ctx) === isNewVersion)
        .filter(s => s.internalLevel! >= min && s.internalLevel! <= max)
        .sort((a, b) => b.internalLevel! - a.internalLevel!);

    return groupBy(inRange, s => formatLevel(s.internalLevel)).map(([level, list]) => {
        const shown = list.flatMap((song): Candidate[] => {
            const own = charts.find(c => c.level === song.internalLevel &&
                c.isNewVersion === (song.versionInternational === ctx.currentVersion));
            const upgrade = own?.upgrades.find(u => u.rank === rank);
            if (!upgrade) return [];
            // 已經在 R 表上的歌要跟現有分數比
            const existing = top.find(s => s.internalLevel === song.internalLevel && s.title === song.title);
            const gain = existing ? '+' + (upgrade.rating - existing.rating) : upgrade.gain;
            if (gain === '+0' || ratingOf(song.internalLevel, song.score) >= upgrade.rating) return [];
            return [{ ...song, targetRating: upgrade.rating, ratingGain: gain }];
        });
        return [level, shown] as [string, Candidate[]];
    }).filter(([, list]) => list.length > 0);
};
