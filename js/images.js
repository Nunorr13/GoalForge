// Patch de imagens: logótipos dos clubes (e bandeiras das seleções), fotos dos troféus e dos prémios individuais.
// O jogo não traz imagens reais: o utilizador carrega as suas em Opções > Imagens, tal como os nomes.
// Ficam guardadas no IndexedDB do browser e são aplicadas sempre que o jogo arranca.
//
// Os ficheiros chamam-se pelo id do jogo (ver o modelo em Opções > Imagens > Lista de ids):
//   clubes/benfica.png   trofeus/eu1.png   premios/bola.png
// (ou com prefixo, numa só pasta: clube_benfica.png, trofeu_eu1.png, premio_bola.png).
// Também aceita um JSON { "clubes": { id: url }, "trofeus": { id: url }, "premios": { id: url } } com endereços de imagens.
import { CLUBS, LEAGUES, GUEST_CLUBS } from './data/leagues.js';
import { NAT_TEAMS } from './data/nations.js';
import { CUP_DEFS, SUPER_DEFS, EURO_DEFS, NAT_DEFS, CLUB_WC_DEF } from './comps.js';
import { AWARDS } from './awards.js';

const DB = 'goalforge-images';
const STORE = 'img';
const MAX_BYTES = 3 * 1024 * 1024;

// prémios das ligas (não estão em AWARDS)
export const LEAGUE_AWARDS = {
  liga_mvp: { name: 'Melhor jogador da liga', test: /^Melhor jogador da /, icon: '🎖️' },
  liga_marcador: { name: 'Melhor marcador da liga', test: /^Melhor marcador da /, icon: '🥅' },
  liga_jovem: { name: 'Jovem do ano da liga', test: /^Jovem do ano da /, icon: '🌱' },
};

export const IMG = {}; // 'club:id' | 'trophy:id' | 'award:id' -> src
export const imgFor = (kind, id) => (id ? IMG[`${kind}:${id}`] || null : null);

export function awardKeyOf(name) {
  for (const [k, a] of Object.entries(AWARDS)) if (a.name === name) return k;
  for (const [k, a] of Object.entries(LEAGUE_AWARDS)) if (a.test.test(name)) return k;
  return null;
}

export function validIds() {
  return {
    club: new Set([...Object.keys(CLUBS), ...Object.keys(GUEST_CLUBS), ...Object.keys(NAT_TEAMS)]),
    trophy: new Set([...LEAGUES.map((l) => l.id), ...CUP_DEFS.map((c) => c.id), ...SUPER_DEFS.map((c) => c.id), ...EURO_DEFS.map((c) => c.id), ...Object.keys(NAT_DEFS), CLUB_WC_DEF.id]),
    award: new Set([...Object.keys(AWARDS), ...Object.keys(LEAGUE_AWARDS)]),
  };
}

const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
function openDb() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') { rej(new Error('sem IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const toSrc = (v) => (typeof v === 'string' ? v : typeof URL !== 'undefined' && v instanceof Blob ? URL.createObjectURL(v) : null);

export async function loadImages() {
  try {
    const db = await openDb();
    const st = db.transaction(STORE).objectStore(STORE);
    const [keys, vals] = await Promise.all([req(st.getAllKeys()), req(st.getAll())]);
    keys.forEach((k, i) => { const src = toSrc(vals[i]); if (src) IMG[k] = src; });
  } catch { /* sem imagens */ }
}

export function imageCounts() {
  const n = { club: 0, trophy: 0, award: 0 };
  for (const k of Object.keys(IMG)) { const kind = k.split(':')[0]; if (n[kind] !== undefined) n[kind]++; }
  return n;
}

// Descobre a que é que um ficheiro corresponde pelo caminho/nome. Devolve 'kind:id' ou null.
export function classifyFile(path, ids = validIds()) {
  const lower = path.toLowerCase().replace(/\\/g, '/');
  const base = lower.split('/').pop().replace(/\.(png|jpe?g|webp|gif|svg|avif)$/, '');
  let kind = /(^|\/)(trofeus?|trophies|trophy)\//.test(lower) ? 'trophy' : /(^|\/)(premios?|awards?)\//.test(lower) ? 'award' : null;
  let id = base;
  const pre = base.match(/^(clube|club|logo|selecao|trofeu|trophy|premio|award)[_-](.+)$/);
  if (pre) { id = pre[2]; kind = kind || ({ trofeu: 'trophy', trophy: 'trophy', premio: 'award', award: 'award' }[pre[1]] || 'club'); }
  const order = kind ? [kind] : ['club', 'trophy', 'award'];
  // os ids das seleções têm maiúsculas (nat_PT): compara sem distinguir maiúsculas
  for (const k of order) {
    const real = ids[k].has(id) ? id : [...ids[k]].find((x) => x.toLowerCase() === id);
    if (real) return `${k}:${real}`;
  }
  return null;
}

// Lê os ficheiros escolhidos (imagens e/ou um JSON de endereços) e guarda-os. Devolve um resumo.
export async function importImageFiles(files) {
  const ids = validIds();
  const entries = [];
  let skipped = 0;
  for (const f of files) {
    const path = f.webkitRelativePath || f.name;
    if (/\.json$/i.test(path)) {
      try {
        const raw = JSON.parse(await f.text());
        const sec = { clubes: 'club', trofeus: 'trophy', premios: 'award' };
        for (const [name, kind] of Object.entries(sec)) {
          for (const [id, url] of Object.entries(raw[name] || {})) {
            if (ids[kind].has(id) && typeof url === 'string' && /^(https?:|data:image\/)/.test(url.trim())) entries.push([`${kind}:${id}`, url.trim()]);
            else skipped++;
          }
        }
      } catch { skipped++; }
      continue;
    }
    if (!/^image\//.test(f.type) && !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(path)) { skipped++; continue; }
    const key = classifyFile(path, ids);
    if (!key || f.size > MAX_BYTES) { skipped++; continue; }
    entries.push([key, f]);
  }
  if (entries.length) {
    const db = await openDb();
    const tx = db.transaction(STORE, 'readwrite');
    const st = tx.objectStore(STORE);
    for (const [k, v] of entries) st.put(v, k);
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  }
  const n = { club: 0, trophy: 0, award: 0 };
  for (const [k] of entries) n[k.split(':')[0]]++;
  return { ...n, skipped, total: entries.length };
}

export async function clearImages() {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    await new Promise((res) => { tx.oncomplete = res; tx.onerror = res; });
  } catch { /* nada */ }
}

// Modelo com todos os ids (e o nome atual de cada coisa) para saber como chamar os ficheiros
export function imagesTemplate() {
  const ids = validIds();
  const nameOf = (id) => CLUBS[id]?.name || GUEST_CLUBS[id]?.name || NAT_TEAMS[id]?.name || id;
  const comp = (id) => [...LEAGUES, ...CUP_DEFS, ...SUPER_DEFS, ...EURO_DEFS, ...Object.values(NAT_DEFS), CLUB_WC_DEF].find((c) => c.id === id)?.name || id;
  return {
    _info: 'GoalForge - patch de imagens. Põe as imagens em pastas "clubes", "trofeus" e "premios" com o id como nome (ex.: clubes/benfica.png, trofeus/eu1.png, premios/bola.png) e carrega a pasta em Opções > Imagens. Em alternativa, preenche os endereços (https://...) neste ficheiro e carrega-o. PNG/JPG/WEBP/SVG até 3 MB.',
    clubes: Object.fromEntries([...ids.club].map((id) => [id, `(${nameOf(id)})`])),
    trofeus: Object.fromEntries([...ids.trophy].map((id) => [id, `(${comp(id)})`])),
    premios: Object.fromEntries([...ids.award].map((id) => [id, `(${AWARDS[id]?.name || LEAGUE_AWARDS[id]?.name})`])),
  };
}
