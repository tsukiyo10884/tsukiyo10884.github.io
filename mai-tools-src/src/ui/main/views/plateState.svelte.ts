import type { PlateType } from '../../../core/achievements';

export const plate = $state({
    version: null as { versionName: string; plateName: string } | null,
    type: null as PlateType | null
});
