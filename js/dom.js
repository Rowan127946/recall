// Small helpers for building the page.
// Text always goes in as plain text, never as HTML, so pasted notes cannot run code.
import katex from '../vendor/katex/katex.mjs';

// h('button', { class: 'btn', onclick: f }, 'Save') makes <button class="btn">Save</button>
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
  return el;
}

export const dot = type => h('i', { class: 'dot ' + type });

// Text with formulas: $...$ within a line, $$...$$ on its own line. \$ is a plain dollar sign.
export function richText(text, tag = 'span', props = {}) {
  const el = h(tag, props);
  el.classList.add('text');
  const find = /\\\$|\$\$([\s\S]+?)\$\$|\$((?:\\.|[^$\\])+)\$/g;
  let from = 0;
  for (const m of text.matchAll(find)) {
    el.append(text.slice(from, m.index));
    from = m.index + m[0].length;
    if (m[0] === '\\$') el.append('$');
    else el.append(formula(m[1] ?? m[2], m[1] !== undefined));
  }
  el.append(text.slice(from));
  return el;
}

function formula(tex, block) {
  const box = h('span', { class: block ? 'eq' : '' });
  try {
    // MathML lets the browser draw formulas in STIX Two Math, to match the text.
    katex.render(tex, box, { displayMode: block, output: 'mathml', trust: false, strict: 'ignore' });
    // Keep V;ν tight: no gap after a comma or semicolon in an index.
    for (const mo of box.querySelectorAll('msub mo[separator], msup mo[separator], msubsup mo[separator]')) { mo.setAttribute('lspace', '0'); mo.setAttribute('rspace', '0'); }
  } catch {
    box.textContent = tex;
    box.className = 'badmath';
    box.title = 'This formula has a mistake';
  }
  return box;
}

// What Claude added, and what it thinks is wrong in your notes.
export function importNotes({ addedByClaude = [], check = [] }) {
  const part = (label, list) => list.length ? h('div', { class: 'remark' }, h('b', {}, label), h('ul', {}, list.map(t => h('li', {}, richText(t))))) : '';
  return h('div', {}, part('Check this', check), part('Added by Claude', addedByClaude));
}

// Asks a yes or no question in the page. Returns true for yes.
export function confirmBox(message, yes, no = 'Cancel') {
  const box = document.getElementById('ask');
  return new Promise(done => {
    const close = answer => { box.onclose = null; box.close(); done(answer); };
    box.replaceChildren(h('p', {}, message), h('div', { class: 'go' },
      h('button', { class: 'btn', onclick: () => close(false) }, no),
      h('button', { class: 'btn main', onclick: () => close(true) }, yes)));
    box.onclose = () => done(false); // Escape or the back gesture
    box.showModal();
  });
}
