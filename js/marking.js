// Marks answers. This is the one place to change if Claude or Ollama marks answers later:
// each function returns { result, note }, where result is 'right', 'partly', 'wrong',
// or null when you must mark it yourself. The test screen always lets you overrule it.
import { parseNumber } from './numbers.js';
import { convert } from './units.js';

export const markChoice = (question, chosen) => ({ result: chosen === question.right ? 'right' : 'wrong', note: '' });

// "412530 au" typed in one box is split into number and unit.
export function splitNumber(number, unit) {
  if (unit.trim() || parseNumber(number) !== null) return [number.trim(), unit.trim()];
  const text = number.trim();
  for (let i = text.length - 1; i > 0; i--) if (parseNumber(text.slice(0, i)) !== null) return [text.slice(0, i).trim(), text.slice(i).trim()];
  return [text, ''];
}

export function markNumber(question, typedNumber, typedUnit) {
  const [number, unit] = splitNumber(typedNumber, typedUnit);
  const value = parseNumber(number), want = parseNumber(question.value);
  if (value === null) return { result: 'wrong', note: number ? 'This is not a number the app can read.' : '' };
  const near = v => Math.abs(v - want) <= Math.abs(want) * (question.tolerance / 100 + 1e-9);
  if (!unit !== !question.unit) { // one has a unit, the other does not
    if (!near(value)) return { result: 'wrong', note: '' };
    return { result: 'partly', note: unit ? 'The number is right, but the answer has no unit.' : 'The number is right, but the unit is missing.' };
  }
  const factor = unit ? convert(unit, question.unit) : 1;
  if (factor === null) return { result: 'wrong', note: near(value) ? 'The number is right, but the unit does not match.' : 'The unit does not match.' };
  return { result: near(value * factor) ? 'right' : 'wrong', note: '' };
}

// ticked: how many key points you included
export function markPoints(ticked, total) {
  if (!total) return { result: null, note: '' };
  return { result: ticked === total ? 'right' : ticked ? 'partly' : 'wrong', note: '' };
}
