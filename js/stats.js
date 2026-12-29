// Counts results and sorts the Library. Counts always come from the saved answers.
import { titleOf, TYPES } from './facts.js';

export function countResults(answers) {
  const c = { asked: 0, right: 0, partly: 0, wrong: 0, percent: null };
  for (const a of answers) { c.asked++; c[a.result]++; }
  if (c.asked) c.percent = Math.round(100 * c.right / c.asked); // null means never asked
  return c;
}

// Returns a Map from fact id to that fact's answers, newest first.
export function groupAnswers(answers) {
  const map = new Map();
  for (const a of answers) map.has(a.factId) ? map.get(a.factId).push(a) : map.set(a.factId, [a]);
  for (const list of map.values()) list.sort((a, b) => b.at - a.at);
  return map;
}

// Each row is { fact, count }. Facts never asked go last when sorting by percent.
const share = r => r.count.asked ? r.count.right / r.count.asked : 2;
export const SORTS = {
  'Newest': (a, b) => b.fact.createdAt - a.fact.createdAt,
  'Oldest': (a, b) => a.fact.createdAt - b.fact.createdAt,
  'Most wrong': (a, b) => b.count.wrong - a.count.wrong,
  'Most right': (a, b) => b.count.right - a.count.right,
  'Weakest percent': (a, b) => share(a) - share(b),
  'Most asked': (a, b) => b.count.asked - a.count.asked,
  'Least asked': (a, b) => a.count.asked - b.count.asked
};

export function selectRows(rows, { search = '', topic = null, type = null, sort = 'Newest' }) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(({ fact: f }) => {
    if (topic !== null && f.topic !== topic) return false;
    if (type !== null && f.type !== type) return false;
    if (!words.length) return true;
    const all = [titleOf(f), f.topic, f.source, f.answer, TYPES[f.type], ...f.keyPoints, ...f.questions.map(q => q.text)].join(' ').toLowerCase();
    return words.every(w => all.includes(w));
  }).sort((a, b) => SORTS[sort](a, b) || titleOf(a.fact).localeCompare(titleOf(b.fact)));
}
