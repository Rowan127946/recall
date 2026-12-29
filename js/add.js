// The form to add a fact by hand. Also used to edit a fact, from the Library or from an import.
import { h, dot, richText, importNotes, confirmBox } from './dom.js';
import { TYPES, LEVELS, MAX_POINTS, emptyQuestion, cleanFact, titleOf } from './facts.js';
import { store, saveFact } from './store.js';

const root = document.getElementById('hand'), scroller = document.getElementById('add');
const KEY = 'draft'; // an unsaved new fact survives if the tablet closes the app
let saveEdit = saveFact; // where an edited fact goes
let draft, editing = null, more = false, touched = false, saving = false, afterEdit = () => {};

const blank = (keep = {}) => ({ name: '', topic: keep.topic ?? '', source: keep.source ?? '', type: keep.type ?? 'concept', answer: '', keyPoints: ['', '', '', ''], questions: [emptyQuestion('recall')] });

function readDraft() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.questions) && Array.isArray(d.keyPoints)) return d; } catch {}
  return null;
}
function keepDraft() {
  touched = true;
  if (editing) return;
  try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch {}
}
const dropDraft = () => { try { localStorage.removeItem(KEY); } catch {} };

export const isEditing = () => editing !== null;

export function startAdd() {
  if (draft) return; // keep whatever is being written
  draft = readDraft() ?? blank();
  more = !!(draft.name || draft.source || draft.keyPoints.some(Boolean) || draft.questions.length > 1);
  draw();
}

// done(id) runs after saving or cancelling. save(fact) stores the result.
// Returns false if the user keeps their other edit.
export async function startEdit(fact, done, save = saveFact) {
  if (editing && touched && editing !== fact.id && !await confirmBox('You have unsaved changes to another fact. Discard them?', 'Discard')) return false;
  if (editing === fact.id && touched) return true;
  editing = fact.id;
  afterEdit = done;
  saveEdit = save;
  draft = structuredClone(fact);
  while (draft.keyPoints.length < MAX_POINTS) draft.keyPoints.push('');
  draft.questions = draft.questions.map(q => {
    const full = { ...emptyQuestion(q.level), ...q };
    while (full.wrong.length < 3) full.wrong.push('');
    return full;
  });
  if (!draft.questions.length) draft.questions.push(emptyQuestion('recall'));
  more = true;
  touched = false;
  draw();
  scroller.scrollTop = 0;
  return true;
}

function leaveEdit() {
  const id = editing;
  editing = null;
  draft = null;
  touched = false;
  startAdd();
  afterEdit(id);
}

// A labelled box tied to target[key]. Shows a preview when the text has a formula.
let fieldNo = 0;
function field(label, target, key, { lines = true, preview = true, ...props } = {}) {
  const id = 'f' + fieldNo++;
  const show = h('div', { class: 'preview serif' });
  const paint = () => {
    const t = String(target[key] ?? '');
    show.hidden = !preview || !t.includes('$');
    if (!show.hidden) show.replaceChildren(richText(t));
  };
  const input = h(lines ? 'textarea' : 'input', { id, value: target[key] ?? '', autocomplete: 'off', ...(lines ? { rows: 2 } : { type: 'text' }), ...props,
    oninput: e => { target[key] = e.target.value; keepDraft(); paint(); } });
  paint();
  return h('div', { class: 'field' }, h('span', {}, h('label', { for: id }, label)), input, show);
}

const pick = (options, value, choose, withDots) => h('div', { class: 'pick' }, Object.entries(options).map(([k, name]) =>
  h('button', { type: 'button', 'aria-pressed': String(k === value), onclick: () => { choose(k); keepDraft(); draw(); } }, withDots && dot(k), name)));

function topicField() {
  const box = field('Topic', draft, 'topic', { lines: false, preview: false });
  const input = box.querySelector('input');
  const known = [...new Set(store.facts.map(f => f.topic).filter(Boolean))].sort();
  const list = h('div', { class: 'pick' });
  const paint = () => {
    const t = input.value.trim().toLowerCase();
    list.replaceChildren(...known.filter(k => k.toLowerCase().includes(t) && k !== input.value).slice(0, 5).map(k =>
      h('button', { type: 'button', onclick: () => { input.value = draft.topic = k; keepDraft(); paint(); } }, k)));
    list.style.marginTop = list.children.length ? '8px' : '0';
  };
  input.addEventListener('input', paint);
  paint();
  box.append(list);
  return box;
}

function questionBlock(q, i) {
  const n = i + 1;
  return h('div', { class: 'block' },
    i > 0 && field(`Question ${n}`, q, 'text'),
    h('div', { class: 'cap' }, i ? 'Level' : 'Level of question 1'),
    pick(LEVELS, q.level, v => { q.level = v; q.kind = v === 'recognise' ? 'choice' : q.kind === 'choice' ? 'open' : q.kind; }),
    q.level === 'recognise'
      ? [field('Right option', q, 'right', { lines: false }), q.wrong.map((_, w) => field(`Wrong option ${w + 1}`, q.wrong, w, { lines: false }))]
      : [h('div', { class: 'cap' }, 'Answer is'),
        pick({ open: 'Words or a formula', number: 'A number' }, q.kind, v => { q.kind = v; }),
        q.kind === 'number'
          ? h('div', { class: 'row' }, field('Number', q, 'value', { lines: false, preview: false }), field('Unit', q, 'unit', { lines: false, preview: false, autocapitalize: 'off' }), field('Rounding, %', q, 'tolerance', { lines: false, preview: false, inputmode: 'decimal' }))
          : field('Answer to this question, if different', q, 'answer')],
    i > 0 && h('button', { type: 'button', class: 'link', onclick: () => { draft.questions.splice(i, 1); keepDraft(); draw(); } }, `Remove question ${n}`));
}

function draw() {
  fieldNo = 0;
  const top = scroller.scrollTop;
  const quick = h('div', {},
    h('h1', {}, editing ? 'Edit fact' : 'Add a fact'),
    importNotes(draft),
    draft.addedByClaude?.length || draft.check?.length ? h('button', { class: 'link', onclick: () => { draft.addedByClaude = []; draft.check = []; keepDraft(); draw(); } }, 'Remove these remarks') : '',
    field('Question', draft.questions[0], 'text'),
    field('Answer', draft, 'answer'),
    h('p', { class: 'hint' }, 'Put formulas between $ signs. In tensors, use a comma for a partial derivative and a semicolon for a covariant one: ', h('code', {}, '$V^\\mu{}_{;\\nu}$')),
    topicField(),
    h('div', { class: 'cap' }, 'Type'),
    pick(TYPES, draft.type, v => { draft.type = v; }, true),
    h('div', { id: 'problems' }),
    h('div', { class: 'go' },
      h('button', { class: 'btn main', id: 'save', onclick: save }, 'Save'),
      editing && h('button', { class: 'btn', onclick: leaveEdit }, 'Cancel'),
      h('button', { class: 'btn', id: 'more', onclick: () => { more = !more; draw(); } }, more ? 'Fewer details' : 'More details')),
    h('p', { id: 'saved', role: 'status' }));
  const extra = more && h('div', {},
    h('h2', { class: 'sec' }, 'About this fact'),
    field('Short name for the Library', draft, 'name', { lines: false }),
    field('Source', draft, 'source', { lines: false, preview: false }),
    h('h2', { class: 'sec' }, 'Key points a correct answer needs'),
    draft.keyPoints.map((_, i) => field(`Key point ${i + 1}`, draft.keyPoints, i, { lines: false })),
    h('h2', { class: 'sec' }, 'Questions'),
    draft.questions.map(questionBlock),
    h('div', { class: 'go' }, h('button', { class: 'btn', id: 'another', onclick: () => {
      const used = new Set(draft.questions.map(q => q.level));
      draft.questions.push(emptyQuestion(Object.keys(LEVELS).find(l => !used.has(l)) ?? 'recall'));
      keepDraft();
      draw();
    } }, 'Add another question'), h('button', { class: 'btn main', onclick: save }, 'Save')));
  root.replaceChildren(h('div', { class: 'form' + (more ? ' more' : '') }, quick, extra || ''));
  scroller.scrollTop = top;
}

async function save() {
  const { fact, problems } = cleanFact(draft);
  const box = document.getElementById('problems');
  box.replaceChildren();
  const complain = list => { box.append(h('div', { class: 'err', role: 'alert' }, h('ul', {}, list.map(p => h('li', {}, p))))); box.scrollIntoView({ block: 'nearest' }); };
  if (problems.length) return complain(problems);
  if (saving) return; // a double tap must not save twice
  saving = true;
  try { await (editing ? saveEdit : saveFact)(fact); } catch (e) {
    return complain([`Not saved. The device reported: ${e?.message ?? e}`]);
  } finally { saving = false; }
  if (editing) return leaveEdit();
  draft = blank(draft); // keep topic, source and type for the next fact
  more = false;
  dropDraft();
  touched = false;
  draw();
  scroller.scrollTop = 0;
  document.getElementById('saved').textContent = `Saved: ${titleOf(fact)}`;
}
