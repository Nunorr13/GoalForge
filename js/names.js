// Nomes personalizados: um ficheiro JSON (Opções > Carregar nomes personalizados) muda os nomes de clubes,
// ligas e competições. Fica guardado no browser e é aplicado sempre que o jogo arranca.
// Formato: { "clubes": { id: [nome, sigla] | nome }, "ligas": { id: nome }, "competicoes": { id: nome } }
import { CLUBS, LEAGUES, GUEST_CLUBS } from './data/leagues.js';
import { CUP_DEFS, SUPER_DEFS, EURO_DEFS, NAT_DEFS, CLUB_WC_DEF } from './comps.js';
import { MEDIA } from './data/media.js';

const KEY = 'goalforge-names';
const hasStorage = () => typeof localStorage !== 'undefined';
const compDefs = () => [...CUP_DEFS, ...SUPER_DEFS, ...EURO_DEFS, ...Object.values(NAT_DEFS), CLUB_WC_DEF];
const anyClub = (id) => CLUBS[id] || GUEST_CLUBS[id];

export function loadCustomNames() {
  if (!hasStorage()) return null;
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

export function clearCustomNames() { if (hasStorage()) localStorage.removeItem(KEY); }

// Valida e limpa o ficheiro: só aceita ids que existem e textos curtos
export function parseNamesFile(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { error: 'O ficheiro não é um JSON válido.' }; }
  if (!raw || typeof raw !== 'object') return { error: 'Formato desconhecido.' };
  const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const out = { clubes: {}, ligas: {}, competicoes: {}, media: {} };
  for (const [id, v] of Object.entries(raw.clubes || {})) {
    if (!anyClub(id)) continue;
    const name = str(Array.isArray(v) ? v[0] : typeof v === 'object' && v ? v.nome || v.name : v, 40);
    const short = str(Array.isArray(v) ? v[1] : typeof v === 'object' && v ? v.sigla || v.short : null, 6);
    if (name) out.clubes[id] = short ? [name, short] : [name];
  }
  for (const [id, v] of Object.entries(raw.ligas || {})) if (LEAGUES.some((l) => l.id === id) && str(v, 50)) out.ligas[id] = str(v, 50);
  const ids = new Set(compDefs().map((c) => c.id));
  for (const [id, v] of Object.entries(raw.competicoes || {})) if (ids.has(id) && str(v, 50)) out.competicoes[id] = str(v, 50);
  for (const [id, v] of Object.entries(raw.media || {})) if (MEDIA.some((m) => m.id === id) && str(v, 40)) out.media[id] = str(v, 40);
  const counts = { clubes: Object.keys(out.clubes).length, ligas: Object.keys(out.ligas).length, competicoes: Object.keys(out.competicoes).length, media: Object.keys(out.media).length };
  if (!counts.clubes && !counts.ligas && !counts.competicoes && !counts.media) return { error: 'O ficheiro não tem nenhum nome reconhecido (verifica os ids).' };
  return { names: out, counts };
}

export function saveCustomNames(names) { if (hasStorage()) localStorage.setItem(KEY, JSON.stringify(names)); }

// Muda os nomes nos dados do jogo (e nas competições já criadas no mundo, se houver)
export function applyCustomNames(world = null, names = loadCustomNames()) {
  if (!names) return false;
  for (const [id, [name, short]] of Object.entries(names.clubes || {})) {
    const club = anyClub(id);
    if (!club) continue;
    club.name = name;
    if (short) club.short = short;
  }
  for (const l of LEAGUES) if (names.ligas?.[l.id]) l.name = names.ligas[l.id];
  for (const d of compDefs()) if (names.competicoes?.[d.id]) d.name = names.competicoes[d.id];
  for (const m of MEDIA) if (names.media?.[m.id]) m.name = names.media[m.id];
  if (world?.comps) {
    const byId = Object.fromEntries(compDefs().map((d) => [d.id, d.name]));
    for (const c of Object.values(world.comps)) if (byId[c.id]) c.name = byId[c.id];
  }
  return true;
}

// Modelo para editar: os nomes atuais de tudo (os do jogo ou os personalizados)
export function namesTemplate() {
  return {
    _info: 'GoalForge - modelo de nomes. Edita os nomes (mantém os ids da esquerda) e carrega em Opções > Carregar nomes personalizados. Clubes: [nome, sigla de 3-4 letras].',
    clubes: Object.fromEntries([...Object.values(CLUBS), ...Object.values(GUEST_CLUBS)].map((c) => [c.id, [c.name, c.short]])),
    ligas: Object.fromEntries(LEAGUES.map((l) => [l.id, l.name])),
    competicoes: Object.fromEntries(compDefs().map((d) => [d.id, d.name])),
    media: Object.fromEntries(MEDIA.map((m) => [m.id, m.name])),
  };
}
