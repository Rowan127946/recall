// "From notes": copy your notes for a Claude chat, paste the reply, then review each fact.
import { h, dot, richText, importNotes, confirmBox } from './dom.js';
import { TYPES, titleOf, cleanFact } from './facts.js';
import { makePrompt, readReply } from './import.js';
import { questionLine } from './library.js';
import { store, saveFact } from './store.js';

const root = document.getElementById('notes');
const KEY = 'import'; // notes and unreviewed facts survive if the tablet closes the app
let state = { notes: '', reply: '', items: [] };
let copied = '', said = [], go = () => {};

try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s && Array.isArray(s.items)) state = { notes: String(s.notes ?? ''), reply: String(s.reply ?? ''), items: s.items };
} catch {}
function keep() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

async function copy() {
  if (!state.notes.trim()) { copied = 'Paste your notes first.'; return draw(); }
  const text = makePrompt(state.notes);
  try { await navigator.clipboard.writeText(text); } catch {
    // Older browsers: select the text in a hidden box and copy it.
    const box = h('textarea', { value: text, style: 'position:fixed;opacity:0' });
    root.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    if (!ok) { copied = 'This browser did not allow copying.'; return draw(); }
  }
  copied = 'Copied. Paste it into a Claude chat and send it.';
  draw();
}

function read() {
  const { items, notes } = readReply(state.reply);
  said = notes;
  if (items.length) {
    state.items.push(...items); // added to any facts still waiting from an earlier reply
    state.reply = '';
    said = [`${plural(items.length, 'fact')} found.`, ...notes];
  }
  keep();
  draw();
  if (items.length) root.querySelector('#review').scrollIntoView({ block: 'start' });
}

// Same name or same first question as a fact in the Library
function isDouble(fact) {
  const same = (a, b) => a && b && a.trim().toLowerCase() === b.trim().toLowerCase();
  return store.facts.some(f => same(f.name, fact.name) || f.questions.some(q => same(q.text, fact.questions[0]?.text)));
}

function remove(item) {
  state.items = state.items.filter(i => i !== item);
  keep();
}
async function keepFacts(items) {
  try {
    for (const item of items) { await saveFact(item.fact); remove(item); }
    said = [`${items.length === 1 ? `Saved: ${titleOf(items[0].fact)}` : `Saved ${plural(items.length, 'fact')}`}.`];
  } catch (e) { said = [`Not saved. The device reported: ${e?.message ?? e}`]; }
  const list = root.parentElement, top = list.scrollTop;
  draw();
  list.scrollTop = top;
}

function entry(item) {
  const f = item.fact, double = isDouble(f);
  const el = h('article', { class: 'entry' },
    h('h2', {}, richText(titleOf(f))),
    h('div', { class: 'meta' }, dot(f.type), h('span', {}, TYPES[f.type] + (f.topic ? ', ' + f.topic : '') + (f.source ? `. Source: ${f.source}` : ''))),
    richText(f.answer, 'div', { class: 'ans serif' }),
    importNotes(f),
    f.keyPoints.length ? [h('h3', {}, 'Key points'), h('ul', { class: 'plain serif' }, f.keyPoints.map(k => h('li', {}, richText(k))))] : '',
    h('h3', {}, 'Questions'),
    h('ul', { class: 'plain serif' }, f.questions.map(questionLine)));
  const problems = [...item.problems, el.querySelector('.badmath') && 'A formula has a mistake. It is underlined.'].filter(Boolean);
  const remarks = [...problems, ...item.warnings, double && 'Your Library already has a fact like this.'].filter(Boolean);
  if (remarks.length) el.insertBefore(h('div', { class: 'remark' }, h('b', {}, problems.length ? 'Needs an edit' : 'Note'), h('ul', {}, remarks.map(r => h('li', {}, r)))), el.children[2]);
  const save = async fact => { Object.assign(item, { fact, problems: [], warnings: [] }); keep(); };
  el.append(h('div', { class: 'go' },
    h('button', { class: 'btn main', disabled: item.problems.length > 0, onclick: () => keepFacts([item]) }, 'Keep'),
    h('button', { class: 'btn', onclick: () => go('editimport', { fact: f, save }) }, 'Edit'),
    h('button', { class: 'btn', onclick: () => { remove(item); said = [`Deleted: ${titleOf(f)}`]; const s = root.parentElement, top = s.scrollTop; draw(); s.scrollTop = top; } }, 'Delete')));
  return { el, clean: !remarks.length && !f.addedByClaude.length && !f.check.length };
}

function area(id, label, key) {
  return h('div', { class: 'field' }, h('span', {}, h('label', { for: id }, label)),
    h('textarea', { id, value: state[key], autocomplete: 'off', oninput: e => { state[key] = e.target.value; keep(); } }));
}

function draw() {
  const entries = state.items.map(entry);
  const clean = state.items.filter((_, i) => entries[i].clean);
  const status = h('div', { role: 'status', id: 'said' }, said.map(s => h('p', {}, s)));
  root.replaceChildren(h('div', { class: 'import' + (entries.length ? ' review' : '') },
    h('div', {},
      area('mynotes', 'Your notes', 'notes'),
      h('div', { class: 'go' }, h('button', { class: 'btn main', id: 'copy', onclick: copy }, 'Copy for Claude'),
        h('a', { href: 'https://claude.ai/new', target: '_blank', rel: 'noopener noreferrer' }, 'Open Claude'),
        state.notes ? h('button', { class: 'link', onclick: async () => { if (await confirmBox('Clear your notes from this page?', 'Clear')) { state.notes = copied = ''; keep(); draw(); } } }, 'Clear notes') : ''),
      h('p', { role: 'status', id: 'copied' }, copied),
      area('reply', "Claude's reply", 'reply'),
      h('div', { class: 'go' }, h('button', { class: 'btn main', id: 'read', onclick: read }, 'Read reply')),
      entries.length ? '' : status),
    entries.length ? h('div', { id: 'review' }, h('h1', {}, `To review: ${entries.length}`), status,
      h('div', { class: 'go', style: 'margin-top:8px' },
        clean.length ? h('button', { class: 'btn', id: 'keepclean', onclick: () => keepFacts(clean) }, `Keep the ${clean.length} without remarks`) : '',
        h('button', { class: 'link', id: 'deleteall', onclick: async () => { if (await confirmBox(`Delete all ${plural(entries.length, 'fact')} in this review? Nothing in your Library changes.`, 'Delete')) { state.items = []; said = []; keep(); draw(); } } }, 'Delete all')),
      entries.map(e => e.el)) : ''));
}

export const showNotes = draw;
export function initNotes(navigate) {
  go = navigate;
  // Check stored facts again, in case the app was updated since.
  state.items = state.items.filter(i => i?.fact).map(i => { const { fact, problems } = cleanFact(i.fact); return { fact, problems, warnings: Array.isArray(i.warnings) ? i.warnings : [] }; });
}
