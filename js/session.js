// Chooses which facts a test asks, and in what order.
import { pickQuestion } from './schedule.js';

export const DEFAULTS = { minutes: 10, newPerDay: 10 };

export function cleanSettings(raw) {
  const whole = (v, low, high, other) => Number.isInteger(v) && v >= low && v <= high ? v : other;
  return { minutes: whole(raw?.minutes, 1, 180, DEFAULTS.minutes), newPerDay: whole(raw?.newPerDay, 0, 500, DEFAULTS.newPerDay) };
}

// Rough time for one question, used only to fill the minutes you chose.
export function secondsFor(fact, answers) {
  const q = pickQuestion(fact, answers);
  return q.kind === 'choice' ? 25 : fact.type === 'formula' && q.kind === 'open' ? 90 : 60;
}

// Splits what is due into reviews, new facts allowed today, and new facts that must wait.
// answers is a Map from fact id to that fact's past answers, newest first.
export function whatIsDue(facts, answers, settings, today) {
  const past = f => answers.get(f.id) ?? [];
  const due = facts.filter(f => f.due <= today);
  const startedToday = facts.filter(f => past(f).length && past(f).at(-1).day === today).length;
  const room = Math.max(0, settings.newPerDay - startedToday);
  const unseen = due.filter(f => !past(f).length).sort((a, b) => a.createdAt - b.createdAt);
  return {
    reviews: due.filter(f => past(f).length).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.step - b.step), // longest overdue first
    fresh: unseen.slice(0, room),
    waiting: unseen.length - Math.min(room, unseen.length)
  };
}

// Fills the chosen minutes, with about one new fact for every three reviews, then mixes the topics.
export function buildSession(facts, answers, settings, today, random = Math.random) {
  const { reviews, fresh } = whatIsDue(facts, answers, settings, today);
  const old = [...reviews], unseen = [...fresh], chosen = [];
  let left = settings.minutes * 60;
  while (old.length || unseen.length) {
    const fact = (chosen.length % 4 === 3 && unseen.length) || !old.length ? unseen.shift() : old.shift();
    left -= secondsFor(fact, answers.get(fact.id) ?? []);
    if (left < 0 && chosen.length) break;
    chosen.push(fact);
  }
  return mixTopics(chosen, random);
}

// Random order, but the same topic twice in a row only when it cannot be avoided.
export function mixTopics(facts, random = Math.random) {
  const groups = new Map();
  for (const f of facts) groups.has(f.topic) ? groups.get(f.topic).push(f) : groups.set(f.topic, [f]);
  const out = [];
  let last = null;
  while (out.length < facts.length) {
    const open = [...groups].filter(([, g]) => g.length);
    const total = facts.length - out.length;
    // A topic holding more than half of what is left must go now, or it will clump at the end.
    const big = open.find(([t, g]) => t !== last && g.length > total / 2);
    const others = open.filter(([t]) => t !== last);
    const from = big ? [big] : others.length ? others : open;
    const [topic, group] = from[Math.floor(random() * from.length)];
    out.push(group.splice(Math.floor(random() * group.length), 1)[0]);
    last = topic;
  }
  return out;
}
