// The data in memory, shared by all screens. Saves go to the database first,
// so what you see is always what was really saved.
import * as db from './db.js';
import { toDay } from './dates.js';
import { groupAnswers, countResults } from './stats.js';

export const store = { facts: [], answers: new Map(), lastBackup: undefined };
const listeners = [];
export const onChange = f => listeners.push(f);
const changed = () => listeners.forEach(f => f());

export async function load() {
  const [facts, answers, last] = await Promise.all([db.allFacts(), db.allAnswers(), db.getMeta('lastBackup')]);
  store.facts = facts;
  store.answers = groupAnswers(answers);
  store.lastBackup = last;
  changed();
}
export const answersOf = id => store.answers.get(id) ?? [];
export const rows = () => store.facts.map(fact => ({ fact, count: countResults(answersOf(fact.id)) }));
export const dueCount = () => { const t = toDay(); return store.facts.filter(f => f.due <= t).length; };

export async function saveFact(fact) {
  await db.saveFact(fact);
  // Ask the browser not to clear our data when the device runs low on space.
  navigator.storage?.persist?.().catch(() => {});
  await load();
}
export async function deleteFact(id) { await db.deleteFact(id); await load(); }
export async function replaceAll(data) { await db.replaceAll(data); await load(); }
export async function markBackedUp() { await db.setMeta('lastBackup', Date.now()); await load(); }
