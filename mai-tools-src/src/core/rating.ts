/**
 * 單曲 rating(Splash PLUS 之後的公式)。
 * 係數表參考 sgimera/mai_RatingAnalyzer：[達成率 x10000 的下限, 係數]
 */
const COEFFICIENTS: readonly (readonly [number, number])[] = [
    [1005000, 22.4], [1004999, 22.2], [1000000, 21.6], [999999, 21.4],
    [995000, 21.1], [990000, 20.8], [989999, 20.6], [980000, 20.3],
    [970000, 20.0], [969999, 17.6], [940000, 16.8], [900000, 15.2],
    [800000, 13.6], [799999, 12.8], [750000, 12.0], [700000, 11.2],
    [600000, 9.6], [500000, 8.0], [400000, 6.4], [300000, 4.8],
    [200000, 3.2], [100000, 1.6]
];

export const ratingOf = (internalLevel: number | null, score: string | number): number => {
    const level10 = Number(internalLevel) * 10;
    const achievement = parseFloat(String(score)) * 10000;
    const coefficient = COEFFICIENTS.find(([min]) => achievement >= min)?.[1] ?? 0;
    const product = Math.min(achievement, 1005000) * level10 * coefficient;
    return (product - (product % 10000000)) / 10000000;
};
