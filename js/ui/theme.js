// Tema: modo claro/escuro + cor de destaque tirada das cores do clube.
// A cor do clube só é usada nos detalhes (botões, bordas, barras, destaques), nunca nos fundos.
import { CLUBS } from '../data/leagues.js';

const KEY = 'goalforge-ui';
const DEFAULT_ACCENT = '#3ddc84';

export function loadPrefs() {
  try { return { mode: 'dark', teamColor: true, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { mode: 'dark', teamColor: true }; }
}
export function savePrefs(prefs) { localStorage.setItem(KEY, JSON.stringify(prefs)); }

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h / 6, s, l };
}

function hslToHex({ h, s, l }) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};

// Escolhe a cor mais "viva" do clube e ajusta-a para ler bem no modo atual
export function accentFor(clubId, mode) {
  const club = CLUBS[clubId];
  let base = DEFAULT_ACCENT;
  if (club) {
    const cands = [club.c1, club.c2].map((c) => ({ c, ...hexToHsl(c) })).filter((x) => x.s >= 0.25 && x.l > 0.12 && x.l < 0.92);
    if (cands.length) base = cands.sort((a, b) => b.s - a.s)[0].c;
  }
  const hsl = hexToHsl(base);
  hsl.s = Math.min(hsl.s, mode === 'light' ? 0.8 : 0.75);
  hsl.l = mode === 'light' ? Math.min(Math.max(hsl.l, 0.3), 0.42) : Math.min(Math.max(hsl.l, 0.52), 0.66);
  return hslToHex(hsl);
}

export function applyTheme(state) {
  const prefs = loadPrefs();
  const root = document.documentElement;
  root.dataset.theme = prefs.mode;
  const clubId = prefs.teamColor && state && state.player && state.player.contract ? state.player.contract.clubId : null;
  // Mundial a decorrer: tudo dourado em vez das cores do clube
  const wc = Object.values(state?.world?.comps || {}).some((c) => c.worldCup && !c.done);
  root.dataset.event = wc ? 'wc' : '';
  const accent = wc ? (prefs.mode === 'light' ? '#a67c00' : '#e2b93b') : clubId ? accentFor(clubId, prefs.mode) : accentFor(null, prefs.mode);
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-ink', luminance(accent) > 0.35 ? '#111111' : '#ffffff');
  applyHud(prefs);
}

// Tamanho do HUD (Opções): 1 = 720p, 2 = 1080p (normal), 3 = 1440p
export const HUD_SIZES = { 1: { label: '720p', zoom: 0.75 }, 2: { label: '1080p', zoom: 1 }, 3: { label: '1440p', zoom: 1.33 } };
export function applyHud(prefs = loadPrefs()) {
  const z = HUD_SIZES[prefs.hud || 2]?.zoom || 1;
  document.documentElement.style.zoom = z === 1 ? '' : String(z);
}
