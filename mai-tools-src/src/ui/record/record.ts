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
