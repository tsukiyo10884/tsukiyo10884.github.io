const DAN = ['初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段', '九段', '十段'];

/** 個人資料上的段位圖片編號 -> 名稱 */
export const PROFILE_COURSE_TEXT: Record<string, string> = {
    '00': '初心者',
    ...Object.fromEntries(DAN.map((n, i) => [String(i + 1).padStart(2, '0'), n])),
    ...Object.fromEntries(DAN.map((n, i) => [String(i + 12), `真${n}`])),
    '22': '真皆伝',
    '23': '裏皆伝'
};

/** class 圖片編號 00~25 */
export const CLASS_NAMES = [
    'B5', 'B4', 'B3', 'B2', 'B1', 'A5', 'A4', 'A3', 'A2', 'A1', 'S5', 'S4', 'S3', 'S2', 'S1',
    'SS5', 'SS4', 'SS3', 'SS2', 'SS1', 'SSS5', 'SSS4', 'SSS3', 'SSS2', 'SSS1', 'LEGEND'
];
export const classText = (code: string): string | undefined =>
    /^\d{2}$/.test(code) ? CLASS_NAMES[Number(code)] : undefined;

/** 段位認定紀錄的圖片編號 -> 名稱 */
export const RECORD_COURSE_TEXT: Record<string, string> = {
    ...Object.fromEntries(DAN.map((n, i) => [String(1001 + i), n])),
    ...Object.fromEntries(DAN.map((n, i) => [String(1101 + i), `真${n}`])),
    '1121': '真皆伝',
    '1122': '裏皆伝'
};
