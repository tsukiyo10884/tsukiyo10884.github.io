import { CLASS_NAMES } from './profile';

export interface ClassRule {
    name: string;
    group: 'B' | 'A' | 'S' | 'SS' | 'SSS' | 'LEGEND';
    required: number | null;
    win: { up: number; same: number; down: number };
    /** 打贏 BOSS 後下一階的起始點數；0 代表沒有 BOSS 戰 */
    boss: number;
    lose: { up: number; same: number; down: number };
}

const rule = (name: string): ClassRule => {
    const group = name.replace(/\d$/, '') as ClassRule['group'];
    const win = (up: number, same: number, down: number) => ({ up, same, down });
    const table = {
        B: { required: 10, win: win(5, 5, 5), boss: 0, lose: win(0, 0, 0) },
        A: { required: 20, win: win(4, 4, 3), boss: 10, lose: win(1, 1, 1) },
        S: { required: 30, win: win(4, 3, 3), boss: 10, lose: win(1, 2, 3) },
        SS: { required: 50, win: win(3, 3, 2), boss: 10, lose: win(1, 2, 3) },
        SSS: { required: 60, win: win(3, 2, 2), boss: 10, lose: win(1, 2, 3) },
        LEGEND: { required: null, win: win(1, 1, 1), boss: 0, lose: win(1, 1, 1) }
    }[group];
    const result = { name, group, ...table, win: { ...table.win } } as ClassRule;
    // SSS 各階所需點數遞增，SSS2 起打贏下位只給 1 點
    if (group === 'SSS') {
        const n = Number(name.slice(-1));
        result.required = 60 + (5 - n) * 10;
        if (n <= 2) result.win.down = 1;
    }
    return result;
};

export const CLASSES: ClassRule[] = CLASS_NAMES.map(rule);

/** 從目前階級打到目標階級最少要幾場 */
export const requiredBattles = (current: string, currentPoint: number, target: string) => {
    const from = CLASSES.findIndex(c => c.name === current);
    const to = CLASSES.findIndex(c => c.name === target);
    const rows = [];
    let normal = 0;
    let boss = 0;
    for (let i = from; i < Math.max(to, from + 1); i++) {
        const cls = CLASSES[i];
        const start = i === from ? currentPoint : CLASSES[i - 1].boss;
        const battles = Math.max(0, Math.ceil((cls.required! - start) / cls.win.up));
        normal += battles;
        if (cls.boss) boss++;
        rows.push({ cls, battles, startText: i === from ? `${currentPoint}分(目前)` : `${start}分` });
    }
    return { rows, normal, boss };
};
