import test from 'node:test';
import assert from 'node:assert/strict';
import { makePrompt, readReply } from '../js/import.js';

const fact = (more = {}) => ({ name: 'Parsec', topic: 'Distances', type: 'unit', answer: '$3.086\\times10^{16}$ m', keyPoints: ['a', 'b'], questions: [{ level: 'recall', text: 'What is a parsec?' }], addedByClaude: [], check: [], ...more });
const json = (...facts) => JSON.stringify({ facts }, null, 2);
const one = text => { const r = readReply(text); assert.equal(r.items.length, 1, JSON.stringify(r.notes)); return r.items[0]; };

test('finds the JSON with text around it', () => {
  const r = readReply(`Here you go {as asked} [1]:\n\`\`\`json\n${json(fact(), fact({ name: 'Two' }))}\n\`\`\`\nI stopped at "section {2}".`);
  assert.deepEqual(r.items.map(i => i.fact.name), ['Parsec', 'Two']);
  assert.deepEqual([r.notes, r.items[0].problems, r.items[0].warnings], [[], [], []]);
});
test('reads two code blocks, and a bare list', () => {
  assert.equal(readReply(json(fact()) + '\nand\n' + json(fact())).items.length, 2);
  assert.equal(readReply('[note] ' + JSON.stringify([fact()])).items.length, 1);
});
test('brackets and quotes inside text do not confuse it', () => assert.equal(one(json(fact({ answer: 'a } ] " { \\ b' }))).fact.answer, 'a } ] " { \\ b'));
test('labels and flags are kept', () => {
  const { fact: f } = one(json(fact({ addedByClaude: ['The value in metres'], check: 'Your notes say 3.36 ly' })));
  assert.deepEqual([f.addedByClaude, f.check], [['The value in metres'], ['Your notes say 3.36 ly']]);
});
test('single backslashes in formulas are repaired', () => {
  const tex = '$V^\\mu{}_{;\\nu}+\\frac{\\rho}{\\theta}\\nabla\\beta\\tau\\upsilon\\neq\\right)$';
  const text = json(fact({ answer: 'X' })).replace('"X"', `"${tex}"`); // not escaped, as a chat might send it
  assert.equal(one(text).fact.answer, tex);
  assert.equal(one(json(fact({ answer: tex }))).fact.answer, tex); // correct JSON is not changed
});
test('real line breaks stay, also inside a formula', () => {
  const answer = 'Line one\nline two\n$$\na = b\n$$';
  assert.equal(one(json(fact({ answer }))).fact.answer, answer);
});
test('extra commas and raw line breaks are repaired', () => {
  assert.equal(one('{"facts":[{"type":"unit","answer":"a\nb","questions":[{"level":"recall","text":"q"},],},],}').fact.answer, 'a\nb');
});
test('a cut off reply keeps the complete facts and says so', () => {
  const r = readReply(json(fact(), fact({ name: 'Two' }), fact({ name: 'Three' })).slice(0, -200));
  assert.deepEqual(r.items.map(i => i.fact.name), ['Parsec', 'Two']);
  assert.match(r.notes[0], /cut off.*2 complete facts/);
});
test('one unreadable fact does not lose the others', () => {
  const r = readReply(json(fact(), fact({ name: 'Bad' }), fact({ name: 'Three' })).replace('"Bad"', 'Bad'));
  assert.deepEqual(r.items.map(i => i.fact.name), ['Parsec', 'Three']);
  assert.match(r.notes[0], /could not be read/);
});
test('text without facts is explained', () => {
  assert.match(readReply('').notes[0], /Paste/);
  assert.match(readReply('Sorry, I cannot do that. {}').notes[0], /No facts found/);
  assert.match(readReply('{"facts":[]}').notes[0], /empty/);
  assert.match(readReply('{"facts":["x"]}').notes[0], /not facts/);
});
test('problems inside a fact are explained', () => {
  assert.deepEqual(one(json(fact({ answer: '', questions: [{ level: 'recognise', text: 'q', right: 'a' }] }))).problems, ['Question 1 needs at least one wrong option.', 'Write the answer.']);
  assert.deepEqual(one(json(fact({ questions: null }))).problems, ['Write a question.']);
});
test('unknown types and levels are reported, near misses accepted', () => {
  const a = one(json(fact({ type: 'law', questions: [{ level: 'expert', text: 'q' }] })));
  assert.deepEqual([a.fact.type, a.fact.questions[0].level, a.warnings.length], ['concept', 'recall', 2]);
  const b = one(json(fact({ type: 'Formula', questions: [{ level: 'Recognize', text: 'q', right: 'a', wrong: ['b'] }] })));
  assert.deepEqual([b.fact.type, b.fact.questions[0].kind, b.warnings.length], ['formula', 'choice', 0]);
});
test('tensor notation is checked', () => {
  assert.match(one(json(fact({ answer: '$\\nabla_\\mu T^{\\mu\\nu}=0$' }))).warnings[0], /comma or semicolon/);
  assert.equal(one(json(fact({ answer: '$T^{\\mu\\nu}{}_{;\\mu}=0$, $\\partial_t\\rho$' }))).warnings.length, 0);
});
test('a reply cannot set ids, dates or the schedule', () => {
  const { fact: f } = one(json(fact({ id: 'mine', due: '2099-01-01', step: 9, level: 'use', added: '2000-01-01' })));
  assert.notEqual(f.id, 'mine');
  assert.deepEqual([f.step, f.level, f.due === f.added], [0, 'recognise', true]);
});
test('a number may come as a JSON number', () => {
  const { fact: f, problems } = one(json(fact({ questions: [{ level: 'use', kind: 'number', text: 'q', value: 3.086e16, unit: 'm' }] })));
  assert.deepEqual([f.questions[0].value, f.questions[0].tolerance, problems], ['3.086e16', 2, []]);
});
test('the instructions carry the notes and the format', () => {
  const p = makePrompt('  My $notes$ & "quotes"  ');
  for (const s of ['My $notes$ & "quotes"', 'addedByClaude', '"check"', 'comma for a partial', '\\\\mu', 'recognise']) assert.ok(p.includes(s), s);
});
