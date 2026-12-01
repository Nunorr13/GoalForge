// Gravação no browser + exportar/importar.
// Normalmente fica no localStorage; quando a gravação é grande demais para o localStorage (muitas ligas e
// estatísticas), passa automaticamente para o IndexedDB do browser (sem limite prático).
const KEY = 'carreira-futebol-save-v1';
const IDB_FLAG = `${KEY}-idb`;
const DB = 'goalforge-save';
const STORE = 'save';

function openDb() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') { rej(new Error('sem IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
let chain = Promise.resolve();
function idbPut(json) {
  // as escritas ficam em fila para nunca gravar uma versão antiga por cima de uma nova
  chain = chain.then(async () => {
    const db = await openDb();
    await new Promise((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(json, KEY); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  }).catch((e) => console.warn('Falha ao gravar (IndexedDB)', e));
  return chain;
}
async function idbGet() {
  const db = await openDb();
  return new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); });
}
async function idbDelete() {
  try { const db = await openDb(); db.transaction(STORE, 'readwrite').objectStore(STORE).delete(KEY); } catch { /* nada */ }
}

export function save(state) {
  const json = JSON.stringify(state);
  try {
    if (json.length > 4500000) throw new Error('grande demais');
    localStorage.setItem(KEY, json);
    if (localStorage.getItem(IDB_FLAG)) { localStorage.removeItem(IDB_FLAG); idbDelete(); }
    return;
  } catch { /* não cabe no localStorage: usa o IndexedDB */ }
  try { localStorage.removeItem(KEY); localStorage.setItem(IDB_FLAG, '1'); } catch { /* nada */ }
  idbPut(json);
}

export async function load() {
  try {
    if (localStorage.getItem(IDB_FLAG)) {
      const raw = await idbGet();
      if (raw) return JSON.parse(raw);
    }
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function clearSave() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(IDB_FLAG);
  idbDelete();
}

export function exportSave(state) {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `carreira-${state.player.name.replace(/\W+/g, '_')}-${state.world.year}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function importSave(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const s = JSON.parse(r.result);
        if (!s.player || !s.world) throw new Error('Ficheiro inválido');
        resolve(s);
      } catch (e) { reject(e); }
    };
    r.onerror = reject;
    r.readAsText(file);
  });
}
