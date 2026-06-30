/* charset.js — character definitions + shared layout config
 * Each glyph: { ch, cp (codepoint), label, kind, group }
 *   kind: 'base' | 'space' | 'mark-above' | 'mark-below'
 * Combining marks are rendered zero-advance so they stack on the previous letter.
 */

const LAYOUT = {
  COLS: 8,          // grid columns for template + sheet slicing
  CELL: 220,        // cell pixel size (square)
  PAD: 18,          // inner padding inside each cell drawing area
  // guide line ratios (fraction of cell height, y from top)
  ascentR: 0.14,
  capR: 0.24,
  xR: 0.42,
  baseR: 0.74,
  descR: 0.90,
  UPM: 1000,        // font units per em
  ASCENDER: 820,
  DESCENDER: -200,
};

function cp(c) { return c.codePointAt(0); }

function mk(ch, label, kind, group) {
  return { ch, cp: cp(ch), label: label || ch, kind: kind || 'base', group };
}

// ---- English ----
const EN_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c => mk(c, c, 'base', 'Latin uppercase'));
const EN_LOWER = 'abcdefghijklmnopqrstuvwxyz'.split('').map(c => mk(c, c, 'base', 'Latin lowercase'));
const DIGITS   = '0123456789'.split('').map(c => mk(c, c, 'base', 'Digits'));
const PUNCT    = ['.', ',', '!', '?', "'", '"', '(', ')', '-', ':', ';', '/', '&', '@']
  .map(c => mk(c, c, 'base', 'Punctuation'));

// ---- Thai ----
const TH_CONS = 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ'
  .split('').map(c => mk(c, c, 'base', 'Thai consonants'));

// Thai vowels: some are above/below combining marks
const TH_VOWELS = [
  mk('ะ', 'ะ', 'base', 'Thai vowels'),
  mk('ั', '◌ั', 'mark-above', 'Thai vowels'),
  mk('า', 'า', 'base', 'Thai vowels'),
  mk('ำ', 'ำ', 'base', 'Thai vowels'),
  mk('ิ', '◌ิ', 'mark-above', 'Thai vowels'),
  mk('ี', '◌ี', 'mark-above', 'Thai vowels'),
  mk('ึ', '◌ึ', 'mark-above', 'Thai vowels'),
  mk('ื', '◌ื', 'mark-above', 'Thai vowels'),
  mk('ุ', '◌ุ', 'mark-below', 'Thai vowels'),
  mk('ู', '◌ู', 'mark-below', 'Thai vowels'),
  mk('เ', 'เ', 'base', 'Thai vowels'),
  mk('แ', 'แ', 'base', 'Thai vowels'),
  mk('โ', 'โ', 'base', 'Thai vowels'),
  mk('ใ', 'ใ', 'base', 'Thai vowels'),
  mk('ไ', 'ไ', 'base', 'Thai vowels'),
];

const TH_TONES = [
  mk('่', '◌่', 'mark-above', 'Thai tone marks'),
  mk('้', '◌้', 'mark-above', 'Thai tone marks'),
  mk('๊', '◌๊', 'mark-above', 'Thai tone marks'),
  mk('๋', '◌๋', 'mark-above', 'Thai tone marks'),
  mk('์', '◌์', 'mark-above', 'Thai tone marks'),
  mk('็', '◌็', 'mark-above', 'Thai tone marks'),
  mk('ํ', '◌ํ', 'mark-above', 'Thai tone marks'),
];

const TH_DIGITS = '๐๑๒๓๔๕๖๗๘๙'.split('').map(c => mk(c, c, 'base', 'Thai digits'));

// space is special (no glyph drawing)
const SPACE = { ch: ' ', cp: 0x20, label: '␣ space', kind: 'space', group: 'Special' };

const CHARSETS = {
  english: [...EN_UPPER, ...EN_LOWER, ...DIGITS, ...PUNCT, SPACE],
  thai: [...TH_CONS, ...TH_VOWELS, ...TH_TONES, ...TH_DIGITS],
};
CHARSETS.both = [...CHARSETS.english, ...CHARSETS.thai];

// group helper for rendering section headers
function groupOf(list) {
  const map = new Map();
  for (const g of list) {
    if (!map.has(g.group)) map.set(g.group, []);
    map.get(g.group).push(g);
  }
  return map;
}

window.HF = window.HF || {};
window.HF.LAYOUT = LAYOUT;
window.HF.CHARSETS = CHARSETS;
window.HF.groupOf = groupOf;
