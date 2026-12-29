// Understands units such as km/s, W m^-2 Hz^-1, Mpc, M_sun or "light-years",
// so an answer in another unit of the same kind can still be right.
//
// A unit is a size in SI and a list of powers: [metre, kilogram, second, ampere, kelvin, radian, mole].
const m = [1, 0, 0, 0, 0, 0, 0], kg = [0, 1, 0, 0, 0, 0, 0], s = [0, 0, 1, 0, 0, 0, 0], A = [0, 0, 0, 1, 0, 0, 0],
  K = [0, 0, 0, 0, 1, 0, 0], rad = [0, 0, 0, 0, 0, 1, 0], mol = [0, 0, 0, 0, 0, 0, 1];
const dims = (a, b, c, d = 0) => [a, b, c, d, 0, 0, 0];
const N = dims(1, 1, -2), J = dims(2, 1, -2), W = dims(2, 1, -3), Pa = dims(-1, 1, -2), T = dims(0, 1, -2, -1);
const DEG = Math.PI / 180, YEAR = 365.25 * 86400;

// Units that take prefixes (k, M, G ...)
const BASE = {
  m: [1, m], g: [1e-3, kg], s: [1, s], A: [1, A], K: [1, K], rad: [1, rad], mol: [1, mol], sr: [1, [0, 0, 0, 0, 0, 2, 0]],
  Hz: [1, dims(0, 0, -1)], N: [1, N], J: [1, J], W: [1, W], Pa: [1, Pa], T: [1, T], C: [1, dims(0, 0, 1, 1)], V: [1, dims(2, 1, -3, -1)],
  eV: [1.602176634e-19, J], pc: [3.0856775814913673e16, m], ly: [9.4607304725808e15, m], yr: [YEAR, s],
  Jy: [1e-26, dims(0, 1, -2)], bar: [1e5, Pa], G: [1e-4, T], erg: [1e-7, J]
};
// Units that do not
const FIXED = {
  au: [1.495978707e11, m], AU: [1.495978707e11, m], min: [60, s], h: [3600, s], hr: [3600, s], d: [86400, s], day: [86400, s],
  dyn: [1e-5, N], dm: [0.1, m], 'Å': [1e-10, m], t: [1000, kg], u: [1.6605390666e-27, kg],
  deg: [DEG, rad], '°': [DEG, rad], arcmin: [DEG / 60, rad], arcsec: [DEG / 3600, rad], mas: [DEG / 3.6e6, rad],
  Msun: [1.98847e30, kg], Rsun: [6.957e8, m], Lsun: [3.828e26, W], Mearth: [5.9722e24, kg], Rearth: [6.371e6, m], '%': [0.01, dims(0, 0, 0)]
};
const PREFIX = { f: 1e-15, p: 1e-12, n: 1e-9, u: 1e-6, m: 1e-3, c: 1e-2, k: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15, E: 1e18 };
const WORDS = { metre: 'm', meter: 'm', gram: 'g', second: 's', sec: 's', kelvin: 'K', radian: 'rad', hertz: 'Hz', newton: 'N', joule: 'J', watt: 'W', pascal: 'Pa', tesla: 'T', gauss: 'G',
  electronvolt: 'eV', parsec: 'pc', lightyear: 'ly', year: 'yr', jansky: 'Jy', minute: 'min', hour: 'h', day: 'd', degree: 'deg', arcminute: 'arcmin', arcsecond: 'arcsec', angstrom: 'Å', percent: '%' };
const WORD_PREFIX = { kilo: 'k', mega: 'M', giga: 'G', milli: 'm', micro: 'u', nano: 'n', centi: 'c', '': '' };

function lookUp(name) {
  if (Object.hasOwn(FIXED, name)) return FIXED[name];
  if (Object.hasOwn(BASE, name)) return BASE[name];
  if (Object.hasOwn(PREFIX, name[0]) && Object.hasOwn(BASE, name.slice(1))) return [PREFIX[name[0]] * BASE[name.slice(1)][0], BASE[name.slice(1)][1]];
  const w = name.toLowerCase().match(/^(kilo|mega|giga|milli|micro|nano|centi|)(\w+?)(?:e?s)?$/);
  if (w) for (const word of [w[2], w[2] + 'e', name.toLowerCase()]) if (Object.hasOwn(WORDS, word)) return lookUp(WORD_PREFIX[w[1]] + WORDS[word]);
  return null;
}

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function tidy(text) {
  return text
    .replace(/\\(?:mathrm|text|rm)\s*\{([^}]*)\}/g, '$1').replace(/\\[,;: ]|[${}]/g, m => m[0] === '\\' ? ' ' : '')
    .replace(/_?\s*(\\odot|☉|⊙)/g, 'sun').replace(/_?\s*(\\oplus|⊕)/g, 'earth').replace(/([MRL])_(sun|earth)/g, '$1$2')
    .replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, x => '^' + [...x].map(c => c === '⁻' ? '-' : c === '⁺' ? '' : SUPER.indexOf(c)).join(''))
    .replace(/[µμ]/g, 'u').replace(/[−–]/g, '-').replace(/\u212b/g, 'Å')
    .replace(/light[\s-]?year/gi, 'lightyear').replace(/astronomical units?/gi, 'au').replace(/electron[\s-]?volt/gi, 'electronvolt')
    .replace(/solar mass(es)?/gi, 'Msun').replace(/solar radi(us|i)/gi, 'Rsun').replace(/solar luminosit(y|ies)/gi, 'Lsun')
    .replace(/\bper\b/gi, '/').trim();
}

// Returns { size, powers }, or null if any part is not known.
export function parseUnit(text) {
  let size = 1;
  const powers = [0, 0, 0, 0, 0, 0, 0];
  let sign = 1, group = 1; // a slash divides by the next unit, or by everything in the next brackets
  let inside = false;
  for (const part of tidy(text).match(/[()/]|[^\s()/*·⋅×]+/g) ?? []) {
    if (part === '/') { sign = -1; continue; }
    if (part === '(') { if (inside) return null; inside = true; group = sign; sign = 1; continue; }
    if (part === ')') { inside = false; group = 1; continue; }
    const [, name, power] = part.match(/^([^\d^+-]+)\^?([+-]?\d+)?$/) ?? [];
    const unit = name && lookUp(name);
    if (!unit) return null;
    const p = Number(power ?? 1) * sign * group;
    size *= unit[0] ** p;
    unit[1].forEach((d, i) => { powers[i] += d * p; });
    sign = 1;
  }
  return { size, powers };
}

// How many of unit "to" are in one of unit "from". null means they are not the same kind of thing.
export function convert(from, to) {
  const plain = t => tidy(t).replace(/\s+/g, ' ').toLowerCase();
  if (plain(from) === plain(to) && !(parseUnit(from) && parseUnit(to))) return 1; // a unit we do not know, written the same way
  const a = parseUnit(from), b = parseUnit(to);
  if (!a || !b || a.powers.some((p, i) => p !== b.powers[i])) return null;
  return a.size / b.size;
}
