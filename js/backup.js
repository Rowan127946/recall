// Backup files: making them, checking them, and deciding when to remind.
import { cleanFact, titleOf, RESULTS, LEVELS } from './facts.js';
import { cleanSettings } from './session.js';
import { isDay } from './dates.js';

const WEEK = 7 * 86400000;

export function makeBackup(facts, answers, settings, now = new Date()) {
  return JSON.stringify({ app: 'recall', version: 1, savedAt: now.toISOString(), settings, facts, answers }, null, 1);
}

// Returns { data } if the whole file is good, or { problem } with the reason.
// A damaged file is refused as a whole, so a restore never loses part of it quietly.
export function readBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { problem: 'This file is not a Recall backup, or it is damaged.' }; }
  if (raw?.app !== 'recall' || !Array.isArray(raw.facts) || !Array.isArray(raw.answers)) return { problem: 'This file is not a Recall backup.' };
  if (raw.version !== 1) return { problem: 'This backup was made by a newer version of Recall. Update the app first.' };
  const facts = [], ids = new Set();
  for (const r of raw.facts) {
    const { fact, problems } = cleanFact(r);
    if (problems.length) return { problem: `Fact ${facts.length + 1}${fact ? ` (${titleOf(fact)})` : ''} is damaged: ${problems[0]}` };
    if (ids.has(fact.id)) return { problem: `Fact ${facts.length + 1} (${titleOf(fact)}) is in the file twice.` };
    ids.add(fact.id);
    facts.push(fact);
  }
  const answers = [], seen = new Set();
  for (const a of raw.answers) {
    const good = a && typeof a.id === 'string' && !seen.has(a.id) && ids.has(a.factId) && Object.hasOwn(RESULTS, a.result) && isDay(a.day) && Number.isFinite(a.at);
    if (!good) return { problem: `Past answer ${answers.length + 1} is damaged.` };
    seen.add(a.id);
    answers.push({ id: a.id, factId: a.factId, at: a.at, day: a.day, result: a.result,
      level: Object.hasOwn(LEVELS, a.level) ? a.level : 'recall', question: String(a.question ?? ''), typed: String(a.typed ?? '') });
  }
  // Backups from stage 1 have no settings.
  return { data: { facts, answers, settings: raw.settings ? cleanSettings(raw.settings) : undefined, savedAt: raw.savedAt } };
}

// Remind a week after the last backup, or a week after the first fact if there was none.
export function backupIsDue(facts, lastBackup, now = Date.now()) {
  if (!facts.length) return false;
  const since = lastBackup ?? facts.reduce((m, f) => Math.min(m, f.createdAt), Infinity);
  return now - since >= WEEK;
}
