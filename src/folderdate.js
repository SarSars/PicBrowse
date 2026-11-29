// Work out when photos were taken from the name of the folder they're in,
// e.g. "2026-02-15 Brendans 80th Tullamore" or "1997". File dates from the
// operating system are not used: copying files to another drive changes them.

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

// Longest names first so "September" wins over "Sep". The lookarounds stop
// month names matching inside words ("Mayo", "Marathon", "Junior").
const MON = `(?<![a-z])(${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')})\\.?(?![a-z])`;
const YEAR = '(?<!\\d)((?:19|20)\\d{2})(?!\\d)';
const DAY = '(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?(?![\\d])';

function valid(year, month, day) {
  if (month < 1 || month > 12) return false;
  if (day === undefined) return true;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

// Tried in order; the first pattern that yields a real calendar date wins.
// Each returns candidate [year, month, day] triples (month/day may be undefined).
const PATTERNS = [
  // 2026-02-15, 2026_02_15, 2026.02.15, 2026 02 15
  [/(?<!\d)(\d{4})([-_. ])(\d{1,2})\2(\d{1,2})(?!\d)/, (m) => [[+m[1], +m[3], +m[4]]]],
  // 20260215
  [/(?<!\d)(\d{4})(\d{2})(\d{2})(?!\d)/, (m) => [[+m[1], +m[2], +m[3]]]],
  // 15-02-2026, 15.02.2026, 15/02/2026: day first (Irish/UK order), month first if that's the only valid reading
  [/(?<!\d)(\d{1,2})([-_./])(\d{1,2})\2(\d{4})(?!\d)/, (m) => [[+m[4], +m[3], +m[1]], [+m[4], +m[1], +m[3]]]],
  // 15 Feb 2026, 15th February 2026
  [new RegExp(`${DAY}[\\s-]+${MON}[\\s,-]+${YEAR}`, 'i'), (m) => [[+m[3], MONTHS[m[2].toLowerCase()], +m[1]]]],
  // Feb 15 2026, February 15th, 2026
  [new RegExp(`${MON}[\\s-]+${DAY}[\\s,-]+${YEAR}`, 'i'), (m) => [[+m[3], MONTHS[m[1].toLowerCase()], +m[2]]]],
  // 2026-02, 2026_02, 2026.02 (not followed by another number, which would be a full date)
  [/(?<!\d)(\d{4})[-_.](\d{1,2})(?![\d])/, (m) => [[+m[1], +m[2]]]],
  // February 2026, Feb-2026
  [new RegExp(`${MON}[\\s,-]+${YEAR}`, 'i'), (m) => [[+m[2], MONTHS[m[1].toLowerCase()]]]],
  // 2026 February
  [new RegExp(`${YEAR}[\\s-]+${MON}`, 'i'), (m) => [[+m[1], MONTHS[m[2].toLowerCase()]]]],
  // 1997, "Kerry 2024", "2024 Kerry"
  [new RegExp(YEAR), (m) => [[+m[1]]]],
];

/**
 * Parse a date from a folder name. Returns { year, month?, day? } with only the
 * parts the name gives, or null if the name contains no recognisable date.
 * Years must be 1900–2099.
 */
export function parseFolderDate(name) {
  if (typeof name !== 'string' || !name) return null;
  for (const [re, toCandidates] of PATTERNS) {
    const m = re.exec(name);
    if (!m) continue;
    for (const [year, month, day] of toCandidates(m)) {
      if (year < 1900 || year > 2099) continue;
      if (month === undefined) return { year };
      if (!valid(year, month, day)) continue;
      return day === undefined ? { year, month } : { year, month, day };
    }
  }
  return null;
}
