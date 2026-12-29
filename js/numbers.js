// Reads numbers the way people write them: 412 530, 412,530, 3.086e16, 3.086 × 10^16, 10⁻²⁶.
// Returns null if the text is not a number.
const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function parseNumber(text) {
  let s = String(text).trim()
    .replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => c === '⁻' ? '-' : c === '⁺' ? '' : SUPER.indexOf(c)).join(''))
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '');
  s = s.replace(/[x×*·]10\^?\{?([+-]?\d+)\}?$/i, 'e$1').replace(/^([+-]?)10\^\{?([+-]?\d+)\}?$/, '$11e$2');
  if (/^[+-]?\d{1,3}(,\d{3})+(\.\d*)?(e|$)/i.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(/^([+-]?\d*),(\d+)/, '$1.$2'); // 3,26 means 3.26
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) && Number.isFinite(Number(s)) ? Number(s) : null;
}
