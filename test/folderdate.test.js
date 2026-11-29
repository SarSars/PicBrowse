import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFolderDate } from '../src/folderdate.js';

const cases = {
  // Full dates
  '2026-02-15 Brendans 80th Tullamore': { year: 2026, month: 2, day: 15 },
  '2026_08_06 Amsterdam': { year: 2026, month: 8, day: 6 },
  '2026.8.6': { year: 2026, month: 8, day: 6 },
  '20260806 Trip': { year: 2026, month: 8, day: 6 },
  '15-02-2026 Party': { year: 2026, month: 2, day: 15 },
  '12.05.2010': { year: 2010, month: 5, day: 12 },
  '02-15-2026': { year: 2026, month: 2, day: 15 }, // only valid month-first
  '15 Feb 2026': { year: 2026, month: 2, day: 15 },
  '15th February 2026': { year: 2026, month: 2, day: 15 },
  'Feb 15th, 2026': { year: 2026, month: 2, day: 15 },
  '2024-05-12 to 2024-05-14': { year: 2024, month: 5, day: 12 },
  // Month and year
  'February 2026': { year: 2026, month: 2 },
  'Sept 2023 Rome': { year: 2023, month: 9 },
  '2026 February': { year: 2026, month: 2 },
  '2026-02 Trip': { year: 2026, month: 2 },
  // Year only
  1997: { year: 1997 },
  'Kerry 2024': { year: 2024 },
  'Mayo 2019': { year: 2019 }, // "Mayo" is not May
  'Junior Cert 2010': { year: 2010 },
  '31-02-2026': { year: 2026 }, // impossible date: keep just the year
};

const none = ['From Phone', 'Old Bawn Debs', 'Marathon', 'IMG 3000', 'Room 101', '1899', '20999', 'Output', '', null, undefined];

describe('parseFolderDate', () => {
  for (const [name, expected] of Object.entries(cases)) {
    it(`"${name}"`, () => assert.deepEqual(parseFolderDate(name), expected));
  }
  it('returns null for names without a date', () => {
    for (const name of none) assert.equal(parseFolderDate(name), null, String(name));
  });
});
