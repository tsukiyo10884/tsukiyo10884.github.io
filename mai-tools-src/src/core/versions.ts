import type { Region, Song, VersionInfo } from './types';

export interface Context {
    region: Region;
    currentVersion: string;
    /** 版本名稱依發行順序(不含合併名稱) */
    versionOrder: string[];
}

const FALLBACK = { jp: 'PRiSM PLUS', intl: 'BUDDiES PLUS' };

export const makeContext = (versions: VersionInfo[], region: Region, today: string): Context => {
    const key = region === 'jp' ? 'startDateJP' : 'startDateIntl';
    const released = versions.filter(v => v[key] && v[key]! <= today);
    return {
        region,
        currentVersion: released.at(-1)?.versionName ?? FALLBACK[region],
        versionOrder: [...new Set(versions.map(v => v.versionName).filter(n => !n.includes('~')))]
    };
};

export const versionOf = (song: Song, region: Region): string | undefined =>
    region === 'jp' ? song.versionJapan : song.versionInternational;

/** 算作「新曲」的版本：CiRCLE 起包含前一個版本 */
export const newVersions = ({ currentVersion, versionOrder }: Context): string[] => {
    const current = versionOrder.indexOf(currentVersion);
    if (current < 0) return versionOrder.slice(-2);
    const circle = versionOrder.indexOf('CiRCLE');
    return circle >= 0 && current >= circle
        ? versionOrder.slice(Math.max(0, current - 1), current + 1)
        : [versionOrder[current]];
};

export const isNewSong = (song: Song, ctx: Context): boolean =>
    newVersions(ctx).includes(versionOf(song, ctx.region)!);
