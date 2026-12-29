// When a fact comes back, and at which level.
//
// fact.step is the place in the list of waits: step 0 is the first test, on the same day.
// fact.level is the level to ask next. If the fact has no question there, the nearest is asked,
// but the level still moves on, so a fact with few questions never gets stuck.
import { addDays } from './dates.js';
import { LEVELS } from './facts.js';

const WAITS = [0, 1, 3, 7, 21, 60]; // days; after that, double each time
const ORDER = Object.keys(LEVELS);  // easiest to hardest

export function waitFor(step) {
  const last = WAITS.length - 1;
  return step <= last ? WAITS[step] : WAITS[last] * 2 ** Math.min(step - last, 10);
}

// Returns the new { step, level, due } after an answer. It does not change the fact itself.
export function nextState({ step, level, due }, result, today) {
  const at = ORDER.indexOf(level);
  // Asked early, from the Library: only a wrong answer changes the schedule.
  if (due > today && result !== 'wrong') return { step, level, due };
  if (result === 'right') return { step: step + 1, level: ORDER[Math.min(at + 1, ORDER.length - 1)], due: addDays(today, waitFor(step + 1)) };
  if (result === 'partly') return { step, level, due: addDays(today, Math.max(1, waitFor(step))) };
  return { step: 1, level: ORDER[Math.max(at - 1, 0)], due: addDays(today, 1) };
}

// The level to really ask: the fact's level, or the nearest that has a question (the easier one if two are as near).
export function levelToAsk(fact) {
  const at = ORDER.indexOf(fact.level);
  const have = [...new Set(fact.questions.map(q => ORDER.indexOf(q.level)))].sort((a, b) => Math.abs(a - at) - Math.abs(b - at) || a - b);
  return ORDER[have[0]];
}

// Rotate the wordings: first one never asked, otherwise the one asked longest ago.
export function pickQuestion(fact, answers) {
  const level = levelToAsk(fact);
  const lastAsked = q => answers.reduce((t, a) => a.question === q.text && a.level === q.level ? Math.max(t, a.at) : t, -1);
  return fact.questions.filter(q => q.level === level).reduce((best, q) => lastAsked(q) < lastAsked(best) ? q : best);
}
