import type { Song } from './types';

export const SCORE_THRESHOLDS = [
    { name: 'clear', score: 80 },
    { name: 'S', score: 97 },
    { name: 'S+', score: 98 },
    { name: 'SS', score: 99 },
    { name: 'SS+', score: 99.5 },
    { name: 'SSS', score: 100 },
    { name: 'SSS+', score: 100.5 }
];

export const PLATE_TYPES = ['極', '将', '神', '舞舞'] as const;
export type PlateType = (typeof PLATE_TYPES)[number] | '覇者';

export const isPlateCompleted = (song: Song, plate: PlateType): boolean => {
    switch (plate) {
        case '極': return !!(song.fc || song.fcp || song.ap || song.app || song.fs || song.fsp || song.fdx || song.fdxp);
        case '将': return parseFloat(song.score) >= 100;
        case '神': return !!(song.ap || song.app);
        case '舞舞': return !!song.fdx;
        case '覇者': return parseFloat(song.score) >= 80;
    }
};

export const ACHIEVEMENT_GROUPS = [
    ['clear', 'S', 'S+', 'SS', 'SS+', 'SSS', 'SSS+'],
    ['AP', 'AP+', 'FC', 'FC+', 'FS', 'FS+', 'FDX', 'FDX+']
];

/** 等級進度頁的達成條件 */
export const isAchieved = (song: Song, goal: string): boolean => {
    const threshold = SCORE_THRESHOLDS.find(t => t.name === goal);
    if (threshold) return parseFloat(song.score) >= threshold.score;
    switch (goal) {
        case 'AP': return !!(song.ap || song.app || song.fdxp);
        case 'AP+': return !!song.app;
        case 'FC': return !!(song.fc || song.ap || song.app || song.fcp || song.fs || song.fsp || song.fdx || song.fdxp);
        case 'FC+': return !!(song.fcp || song.ap || song.app || song.fdx || song.fdxp);
        case 'FS': return !!(song.fs || song.fdx);
        case 'FS+': return !!(song.fsp || song.fdx || song.fdxp);
        case 'FDX': return !!song.fdx;
        case 'FDX+': return !!song.fdxp;
        default: return false;
    }
};
