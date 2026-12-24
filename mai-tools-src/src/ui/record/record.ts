import { SCORE_THRESHOLDS } from '../../core/achievements';

export interface NoteStats { critical_perfect: string; perfect: string; great: string; good: string; miss: string }

export interface PlayRecord {
    no: number; date: string; track: string; title: string; type: string; difficulty: string;
    internalLevel: number | string; image: string; score: string; score_new_record: boolean;
    dx_score: string; dx_score_new_record: boolean; fast: string; late: string; star?: string;
    achive_1: string; achive_2: string; rating: string; rating_plus: string;
    notes: Record<string, NoteStats>; max_combo: string; max_sync: string;
}

/** 尚未有定數的曲子是 '?' 開頭，原樣顯示 */
export const formatRecordLevel = (level: number | string): string =>
    String(level).includes('?') ? String(level) : Number.parseFloat(String(level)).toFixed(1);

// 宴譜面的曲名前三個字是「[類型]」
export const displayTitle = (r: PlayRecord) => r.difficulty === 'utage' ? r.title.substring(3) : r.title;
export const typeLabel = (r: PlayRecord) => r.difficulty === 'utage' ? r.title.substring(0, 3) : `[${r.type.toUpperCase()}]`;

export const JUDGES = [
    { key: 'great', label: 'GR', name: 'Great' },
    { key: 'good', label: 'GD', name: 'Good' },
    { key: 'miss', label: 'MS', name: 'Miss' }
] as const;

export const NOTE_TYPES = ['tap', 'hold', 'slide', 'touch', 'break'];

export const toNumber = (value: string | number | undefined): number =>
    parseFloat(String(value ?? '').replace(/,/g, '')) || 0;

/** 某種音符的 Great / Good / Miss 數量 */
export const slipsOf = (r: PlayRecord, type: string): number[] =>
    JUDGES.map(j => toNumber(r.notes[type]?.[j.key]));

export const hasNotes = (r: PlayRecord, type: string): boolean =>
    Object.values(r.notes[type] ?? {}).some(v => toNumber(v as string) > 0);

export const rankOf = (score: number): string =>
    [...SCORE_THRESHOLDS].reverse().find(t => t.name !== 'clear' && score >= t.score)?.name ?? '—';

/** 同一張譜面的紀錄收在一起(舊→新)，遊玩次數多的排前面 */
export const groupByChart = (records: PlayRecord[]): PlayRecord[][] => {
    const groups = new Map<string, PlayRecord[]>();
    for (const r of records) {
        const key = `${r.title}|${r.type}|${r.difficulty}`;
        groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    // no 越小越新
    return [...groups.values()].map(runs => runs.sort((a, b) => b.no - a.no)).sort((a, b) => b.length - a.length);
};
