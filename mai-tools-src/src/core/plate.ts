import { isPlateCompleted, type PlateType } from './achievements';
import type { Difficulty, RemovedSongEntry, Song } from './types';
import { versionOf, type Context } from './versions';

export const DIFFICULTIES: Difficulty[] = ['basic', 'advanced', 'expert', 'master', 'remaster'];
export const FIRST_ERA = 'maimai ~ maimai PLUS';
export const OLD_ERA = 'maimai ~ FiNALE';

/** 某個名牌版本需要的譜面(排除刪除曲) */
export const plateSongs = (
    songs: Song[], versionName: string, ctx: Context, removed: RemovedSongEntry[], today = new Date()
): Song[] => {
    const gone = new Set(removed
        .filter(e => today > new Date(e.removeDate))
        .flatMap(e => e.removeSongs.map(s => s.title)));
    gone.add('全世界共通リズム感テスト');
    const available = songs.filter(s => !gone.has(s.title));
    const inVersion = (name: string) => available.filter(s => versionOf(s, ctx.region) === name);

    if (versionName === FIRST_ERA) return [...inVersion('maimai'), ...inVersion('maimai PLUS')];
    if (versionName === OLD_ERA) {
        const finale = ctx.versionOrder.indexOf('FiNALE');
        return available.filter(s => {
            const i = ctx.versionOrder.indexOf(s.versionInternational!);
            return i !== -1 && i <= finale;
        });
    }
    return inVersion(versionName);
};

export type Counts = Record<Difficulty, { total: number; completed: number }>;

export const plateCounts = (songs: Song[], plate: PlateType): Counts => {
    const counts = Object.fromEntries(DIFFICULTIES.map(d => [d, { total: 0, completed: 0 }])) as Counts;
    for (const song of songs) {
        const c = counts[song.difficulty];
        if (!c) continue;
        c.total++;
        if (isPlateCompleted(song, plate)) c.completed++;
    }
    return counts;
};
