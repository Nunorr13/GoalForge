// Estado da aplicação e utilitários de interface partilhados.
import { getTeam } from '../data/nations.js';
import { save } from '../storage.js';
import { escapeHtml } from '../utils.js';
import { imgFor } from '../images.js';

export const app = {
  state: null,
  tab: 'semana',
  creator: null,
  ui: {},
  render: () => {},
  save() { if (app.state) save(app.state); },
};

const actions = {};
export function register(map) { Object.assign(actions, map); }
export function runAction(name, el, ev) {
  const fn = actions[name];
  if (!fn) { console.warn('Ação desconhecida', name); return; }
  fn(el.dataset, el, ev);
}

export function toast(text, ms = 2600) {
  const root = document.getElementById('toast');
  const d = document.createElement('div');
  d.textContent = text;
  root.appendChild(d);
  setTimeout(() => d.remove(), ms);
}

export function openModal(html, cls = '') {
  document.getElementById('modal-root').innerHTML = `<div class="modal-bg"><div class="modal ${cls}">${html}</div></div>`;
}
export function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

export const h = escapeHtml;

export function badge(clubId, size = 26) {
  const c = getTeam(clubId);
  if (!c) return '';
  // logótipo carregado pelo utilizador (patch de imagens)
  const src = imgFor('club', clubId);
  if (src) return `<img class="badge-img" src="${h(src)}" width="${size}" height="${Math.round(size * 1.15)}" alt="" loading="lazy" decoding="async">`;
  const fs = c.short.length > 3 ? 7 : 9;
  return `<svg class="badge-club" width="${size}" height="${size * 1.15}" viewBox="0 0 40 46" aria-hidden="true">
    <path d="M20 2 L37 8 V22 C37 34 29 41 20 44 C11 41 3 34 3 22 V8 Z" fill="${c.c1}" stroke="${c.c2}" stroke-width="3"/>
    <path d="M20 2 L37 8 V22 C37 34 29 41 20 44 Z" fill="${c.c2}" opacity="0.25"/>
    <text x="20" y="27" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${c.c2}" stroke="${c.c1}" stroke-width="0.6" font-family="system-ui">${h(c.short)}</text>
  </svg>`;
}

export const clubName = (id) => getTeam(id)?.name || id;

export function ratingClass(r) {
  if (r === null || r === undefined) return 'r-none';
  if (r >= 8) return 'r-hi';
  if (r >= 7) return 'r-good';
  if (r >= 6) return 'r-mid';
  return 'r-low';
}
export const ratingTag = (r) => `<span class="rating ${ratingClass(r)}">${r === null || r === undefined ? '–' : r.toFixed(1)}</span>`;

export function bar(value, max = 100, cls = '') {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return `<div class="bar ${cls}"><i style="width:${pct}%"></i></div>`;
}

export const energyCls = (e) => (e >= 65 ? '' : e >= 40 ? 'y' : 'r');
