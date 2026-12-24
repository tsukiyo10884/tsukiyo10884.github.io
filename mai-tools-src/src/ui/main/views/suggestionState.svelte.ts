export const suggestion = $state({
    rank: 'SSS+',
    selected: null as { group: string | null; isNewVersion: boolean | null } | null
});

export const versionTitle = (isNewVersion: boolean | null) =>
    isNewVersion === null ? '不分新舊' : isNewVersion ? '新曲' : '舊曲';
