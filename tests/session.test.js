import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSession, whatIsDue, mixTopics, cleanSettings, secondsFor } from '../js/session.js';

const D = '2026-12-29', S = { minutes: 10, newPerDay: 10 };
const fact = (id, topic = 't', due = D) => ({ id, topic, due, type: 'concept', level: 'recall', step: 1, createdAt: 0, questions: [{ level: 'recall', kind: 'open', text: 'q' }] });
const many = (n, name, topic) => Array.from({ length: n }, (_, i) => fact(name + i, topic));
const seen = (facts, day = '2026-12-01') => new Map(facts.map(f => [f.id, [{ day, at: 1, question: 'q', level: 'recall' }]]));

test('at most the chosen number of new facts a day', () => {
  const w = whatIsDue(many(15, 'n'), new Map(), S, D);
  assert.deepEqual([w.fresh.length, w.waiting], [10, 5]);
});
test('new facts already started today use up the limit', () => {
  const started = many(8, 's').map(f => ({ ...f, due: '2026-12-30' }));
  const w = whatIsDue([...started, ...many(5, 'n')], seen(started, D), S, D);
  assert.deepEqual([w.reviews.length, w.fresh.length, w.waiting], [0, 2, 3]);
});
test('facts due later are left out, overdue ones come first', () => {
  const f = [fact('a', 't', '2027-01-01'), fact('b'), fact('c', 't', '2026-12-01')];
  assert.deepEqual(whatIsDue(f, seen(f), S, D).reviews.map(x => x.id), ['c', 'b']);
});
test('a session fits the chosen time and mixes in new facts', () => {
  const old = many(30, 'o'), all = [...old, ...many(20, 'n')], answers = seen(old);
  const got = buildSession(all, answers, S, D);
  assert.equal(got.length, 10); // 10 minutes at 60 seconds each
  assert.equal(got.filter(f => f.id[0] === 'n').length, 2);
  assert.equal(new Set(got).size, 10);
});
test('there is always at least one question, and none when nothing is due', () => {
  assert.equal(buildSession(many(3, 'n').map(f => ({ ...f, type: 'formula' })), new Map(), { minutes: 1, newPerDay: 5 }, D).length, 1);
  assert.equal(buildSession([], new Map(), S, D).length, 0);
});
test('the same topic does not come twice in a row when that can be avoided', () => {
  const facts = [...many(5, 'a', 'A'), ...many(3, 'b', 'B'), ...many(2, 'c', 'C')];
  for (let run = 0; run < 300; run++) {
    const out = mixTopics(facts);
    assert.equal(new Set(out).size, 10);
    for (let i = 1; i < 10; i++) assert.notEqual(out[i].topic, out[i - 1].topic);
  }
});
test('bad settings fall back to the defaults', () => {
  assert.deepEqual(cleanSettings({ minutes: 0, newPerDay: 'x' }), S);
  assert.deepEqual(cleanSettings({ minutes: 25, newPerDay: 0 }), { minutes: 25, newPerDay: 0 });
});
