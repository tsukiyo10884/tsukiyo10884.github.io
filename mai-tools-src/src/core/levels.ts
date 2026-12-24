/** 小數部分 .0~.5 一組、.6~.9 一組；先四捨五入避免浮點誤差 */
const splitLevel = (level: number) => {
    const base = Math.floor(level);
    const isPlus = Math.round((level - base) * 10) / 10 >= 0.6;
    return { base, isPlus };
};

export const levelGroup = (level: number): string => {
    const { base, isPlus } = splitLevel(level);
    return isPlus ? `${base}+` : `${base}`;
};

export const levelRange = (level: number) => {
    const { base, isPlus } = splitLevel(level);
    return isPlus ? { min: base + 0.6, max: base + 0.9 } : { min: base, max: base + 0.5 };
};

export const formatLevel = (level: unknown): string => {
    if (typeof level !== 'number' || isNaN(level)) return '';
    const s = String(level);
    return s.includes('.') ? s : `${s}.0`;
};

/** 依 key 分組並保留出現順序 */
export const groupBy = <T>(items: T[], key: (item: T) => string): [string, T[]][] => {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const k = key(item);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(item);
    }
    return [...groups];
};
