import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, readBackup, backupIsDue } from '../js/backup.js';
import { cleanFact } from '../js/facts.js';

const { fact } = cleanFact({ name: 'Parsec', answer: '$3.26$ <b>ly</b>', keyPoints: ['a', 'b'], questions: [{ level: 'recognise', text: 'q', right: 'r', wrong: ['w'] }, { level: 'use', kind: 'number', text: 'n', value: '2', unit: 'pc' }] });
const answer = { id: 'a1', factId: fact.id, at: 5, day: '2026-12-29', result: 'partly', level: 'use', question: 'n', typed: '2' };

test('a backup comes back exactly the same', () => {
  const { data } = readBackup(makeBackup([fact], [answer], { minutes: 25, newPerDay: 3 }));
  assert.deepEqual(data.facts, [fact]);
  assert.deepEqual(data.answers, [answer]);
  assert.deepEqual(data.settings, { minutes: 25, newPerDay: 3 });
  assert.equal(readBackup(makeBackup([fact], [answer])).data.settings, undefined);
});
test('bad files are refused with a reason', () => {
  assert.match(readBackup('hello').problem, /not a Recall backup/);
  assert.match(readBackup('null').problem, /not a Recall backup/);
  assert.match(readBackup('{"app":"recall","version":2,"facts":[],"answers":[]}').problem, /newer/);
  assert.match(readBackup(makeBackup([{ ...fact, answer: '' }], [])).problem, /Parsec.*Write the answer/);
  assert.match(readBackup(makeBackup([null], [])).problem, /Fact 1/);
  assert.match(readBackup(makeBackup([fact, fact], [])).problem, /twice/);
  assert.match(readBackup(makeBackup([fact], [{ ...answer, result: 'maybe' }])).problem, /answer 1/);
});
test('reminder comes a week after the last backup', () => {
  const day = 86400000, f = [{ createdAt: 0 }];
  assert.equal(backupIsDue([], undefined, 99 * day), false);
  assert.equal(backupIsDue(f, undefined, 6 * day), false);
  assert.equal(backupIsDue(f, undefined, 7 * day), true);
  assert.equal(backupIsDue(f, 5 * day, 8 * day), false);
});
