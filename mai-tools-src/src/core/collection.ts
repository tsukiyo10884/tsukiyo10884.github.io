const STYLES = [[8, 'blue'], [48, 'green'], [98, 'red'], [298, 'bronze'], [998, 'silver'], [9998, 'gold']] as const;

/** 旅伴底圖的顏色；覺醒過的一律 rainbow */
export const memberStyle = ({ lv, reborn }: { lv: string | number; reborn: string | number }): string | undefined => {
    if (Number(reborn) > 0) return 'rainbow';
    if (Number(lv) < 1) return undefined;
    return STYLES.find(([max]) => Number(lv) <= max)?.[1];
};

/** maimai-net 的 dispRate 選項 -> 要顯示的項目 */
export const DISP_RATE: Record<string, string[]> = {
    0: ['rating', 'course', 'class'],
    1: ['rating', 'course'],
    2: ['rating', 'class'],
    3: ['course', 'class'],
    4: ['rating'],
    5: ['course'],
    6: ['class'],
    7: []
};
