// What a fact is, and the check every fact passes before it is saved.
// The form and backup files both use this check.
import { parseNumber } from './numbers.js';
import { toDay, isDay } from './dates.js';

export const TYPES = { formula: 'Formula', unit: 'Unit', definition: 'Name or definition', structure: 'Structure', classification: 'Classification', concept: 'Concept' };
export const LEVELS = { recognise: 'Recognise', recall: 'Recall', reverse: 'Reverse', use: 'Use' };
export const RESULTS = { right: 'Right', partly: 'Partly right', wrong: 'Wrong' };
export const MAX_POINTS = 4;

export const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

// kind: 'open' (typed or on paper), 'number' (value and unit), 'choice' (one right option)
export const emptyQuestion = level => ({ level, text: '', kind: level === 'recognise' ? 'choice' : 'open', answer: '', right: '', wrong: ['', '', ''], value: '', unit: '', tolerance: 2 });

// Long numbers become short: 30860000000000000 is written 3.086e16.
const short = n => n !== 0 && (Math.abs(n) >= 1e7 || Math.abs(n) < 1e-4) ? n.toExponential().replace('e+', 'e') : String(n);
const str = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? short(v) : '';
const texts = v => Array.isArray(v) ? v.map(str).filter(Boolean) : [];

function cleanQuestion(q, n, problems) {
  if (!q || typeof q !== 'object') { problems.push(`Question ${n} is not readable.`); return null; }
  const level = Object.hasOwn(LEVELS, q.level) ? q.level : 'recall';
  const out = { level, text: str(q.text), kind: level === 'recognise' ? 'choice' : q.kind === 'number' ? 'number' : 'open' };
  if (!out.text) problems.push(`Question ${n} has no text.`);
  if (out.kind === 'choice') {
    out.right = str(q.right);
    out.wrong = texts(q.wrong);
    if (!out.right) problems.push(`Question ${n} needs the right option.`);
    if (!out.wrong.length) problems.push(`Question ${n} needs at least one wrong option.`);
    if (new Set([out.right, ...out.wrong]).size !== out.wrong.length + 1) problems.push(`Question ${n} has the same option twice.`);
  } else if (out.kind === 'number') {
    out.value = str(q.value);
    out.unit = str(q.unit);
    const t = str(q.tolerance) === '' ? 2 : parseNumber(q.tolerance);
    out.tolerance = t;
    if (parseNumber(out.value) === null) problems.push(`Question ${n} needs a number as its answer, such as 3.086e16.`);
    if (t === null || t < 0 || t > 100) problems.push(`Question ${n}: allowed rounding must be from 0 to 100 percent.`);
  } else out.answer = str(q.answer); // empty means: use the fact's reference answer
  return out;
}

// Returns { fact, problems }. The fact is safe to save only if problems is empty.
export function cleanFact(raw, today = toDay()) {
  const problems = [];
  if (!raw || typeof raw !== 'object') return { fact: null, problems: ['This is not a fact.'] };
  const fact = {
    id: str(raw.id) || newId(),
    name: str(raw.name), topic: str(raw.topic), source: str(raw.source),
    type: Object.hasOwn(TYPES, raw.type) ? raw.type : 'concept',
    answer: str(raw.answer),
    keyPoints: texts(raw.keyPoints).slice(0, MAX_POINTS),
    questions: (Array.isArray(raw.questions) ? raw.questions : []).map((q, i) => cleanQuestion(q, i + 1, problems)),
    // Notes from a Claude import: what was not in your notes, and what looked wrong
    addedByClaude: texts(raw.addedByClaude), check: texts(raw.check),
    added: isDay(raw.added) ? raw.added : today,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
    // Schedule: the next test day, the place in the list of intervals, and the level to ask
    due: isDay(raw.due) ? raw.due : today,
    step: Number.isInteger(raw.step) && raw.step >= 0 ? raw.step : 0,
    level: Object.hasOwn(LEVELS, raw.level) ? raw.level : 'recognise'
  };
  if (!fact.questions.length) problems.unshift('Write a question.');
  if (!fact.answer) problems.push('Write the answer.');
  return { fact, problems };
}

// The name is optional, so fall back to the first question.
export const titleOf = f => f.name || f.questions[0]?.text || 'Untitled';
