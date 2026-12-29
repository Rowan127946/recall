// The data in memory, shared by all screens. Saves go to the database first,
// so what you see is always what was really saved.
import * as db from './db.js';
import { toDay } from './dates.js';
import { cleanSettings, whatIsDue } from './session.js';
import { groupAnswers, countResults } from './stats.js';

export const store = { facts: [], answers: new Map(), lastBackup: undefined, settings: cleanSettings() };
const listeners = [];
export const onChange = f => listeners.push(f);
const changed = () => listeners.forEach(f => f());

export async function load() {
  const [facts, answers, last, settings] = await Promise.all([db.allFacts(), db.allAnswers(), db.getMeta('lastBackup'), db.getMeta('settings')]);
  store.facts = facts;
  store.answers = groupAnswers(answers);
  store.lastBackup = last;
  store.settings = cleanSettings(settings);
  changed();
}
export const answersOf = id => store.answers.get(id) ?? [];
export const rows = () => store.facts.map(fact => ({ fact, count: countResults(answersOf(fact.id)) }));
// New facts over the daily limit are not counted.
export const dueCount = () => {
  const { reviews, fresh } = whatIsDue(store.facts, store.answers, store.settings, toDay());
  return reviews.length + fresh.length;
};

export async function saveFact(fact) {
  await db.saveFact(fact);
  // Ask the browser not to clear our data when the device runs low on space.
  navigator.storage?.persist?.().catch(() => {});
  await load();
}
export async function recordAnswer(answer, fact) { await db.recordAnswer(answer, fact); await load(); }
export async function saveSettings(settings) { await db.setMeta('settings', cleanSettings(settings)); await load(); }
export async function deleteFact(id) { await db.deleteFact(id); await load(); }
export async function replaceAll(data) { await db.replaceAll(data); await load(); }
export async function markBackedUp(time = Date.now()) { await db.setMeta('lastBackup', time); await load(); }
