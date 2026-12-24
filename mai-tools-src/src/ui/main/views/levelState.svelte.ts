/** draft 是輸入框的值，按查詢或改條件後才套用到 applied */
export const level = $state({
    draft: { min: 0 as number | null, max: 0 as number | null },
    applied: { min: 0, max: 0 },
    goal: 'S'
});

export const applyLevel = () => {
    const { min, max } = level.draft;
    if (min === null || max === null || !(min <= max && min >= 1 && max <= 15)) {
        alert('等級範圍必須在 1 到 15 之間，並由低到高');
        return;
    }
    level.applied = { min, max };
};

export const resetLevel = (topLevels: number[]) => {
    const highest = Math.max(...topLevels);
    const max = highest === 0 || !isFinite(highest) ? 10 : highest;
    level.draft = { min: max - 1, max };
    level.applied = { min: max - 1, max };
    level.goal = 'S';
};
