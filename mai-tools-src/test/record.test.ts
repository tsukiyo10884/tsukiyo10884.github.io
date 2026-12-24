import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groupByChart, rankOf, slipsOf, type PlayRecord } from '../src/ui/record/record';

const records: PlayRecord[] = JSON.parse(readFileSync(new URL('../../mai-tools/json/test_data/test_data_record.json', import.meta.url), 'utf8'));

describe('beta 紀錄頁', () => {
    it('同一張譜面收成一組，舊的在前', () => {
        const groups = groupByChart(records);
        expect(groups.flat()).toHaveLength(records.length);
        expect(groups[0]).toHaveLength(9);
        for (const runs of groups) {
            const dates = runs.map(r => r.date);
            expect(dates).toEqual([...dates].sort());
        }
    });

    it('失誤分成 Great / Good / Miss', () => {
        const r = records.find(x => x.no === 2)!;
        expect(slipsOf(r, 'tap')).toEqual([41, 4, 8]);
    });

    it('評價門檻含等號', () => {
        expect([rankOf(100.5), rankOf(100), rankOf(99.9999), rankOf(96.9999)]).toEqual(['SSS+', 'SSS', 'SS+', '—']);
    });
});
