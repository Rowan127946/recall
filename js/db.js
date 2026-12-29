// Saves everything on this device in IndexedDB, the browser's built-in database.
// Three tables: facts, answers (one row per answer given), meta (settings by name).
const TABLES = ['facts', 'answers', 'meta'];
let opening;

function open() {
  return opening ??= new Promise((done, fail) => {
    const r = indexedDB.open('recall', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('facts', { keyPath: 'id' });
      r.result.createObjectStore('answers', { keyPath: 'id' }).createIndex('factId', 'factId');
      r.result.createObjectStore('meta');
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); done(r.result); };
    r.onerror = () => { opening = null; fail(r.error); };
  });
}

// Runs work(transaction). Either every change in it is saved, or none is.
async function run(mode, work) {
  const db = await open();
  return new Promise((done, fail) => {
    const t = db.transaction(TABLES, mode);
    const request = work(t);
    t.oncomplete = () => done(request?.result);
    t.onabort = t.onerror = () => fail(t.error);
  });
}

export const allFacts = () => run('readonly', t => t.objectStore('facts').getAll());
export const allAnswers = () => run('readonly', t => t.objectStore('answers').getAll());
export const saveFact = fact => run('readwrite', t => { t.objectStore('facts').put(fact); });
export const getMeta = name => run('readonly', t => t.objectStore('meta').get(name));
export const setMeta = (name, value) => run('readwrite', t => { t.objectStore('meta').put(value, name); });

// The answer and the fact's new schedule are saved together or not at all.
export const recordAnswer = (answer, fact) => run('readwrite', t => {
  t.objectStore('answers').put(answer);
  t.objectStore('facts').put(fact);
});

export const deleteFact = id => run('readwrite', t => {
  t.objectStore('facts').delete(id);
  const cursor = t.objectStore('answers').index('factId').openCursor(IDBKeyRange.only(id));
  cursor.onsuccess = () => { if (cursor.result) { cursor.result.delete(); cursor.result.continue(); } };
});

// Used when restoring a backup. If anything fails, the old data stays as it was.
export const replaceAll = ({ facts, answers, settings }) => run('readwrite', t => {
  t.objectStore('facts').clear();
  t.objectStore('answers').clear();
  for (const f of facts) t.objectStore('facts').put(f);
  for (const a of answers) t.objectStore('answers').put(a);
  if (settings) t.objectStore('meta').put(settings, 'settings');
});
