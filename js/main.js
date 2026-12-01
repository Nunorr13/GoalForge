// Arranque da aplicação: render e delegação de eventos.
import { app, runAction } from './ui/app.js';
import { load } from './storage.js';
import { initCreator, renderCreator } from './ui/creator.js';
import { renderMain, renderRetired, checkBlocking } from './ui/screens.js';
import { renderMatchScreen, mountMatch } from './ui/matchui.js';
import { ensureShop } from './shop.js';
import { ensurePlayer } from './player.js';
import { ensureSquads } from './squads.js';
import { ensureComps } from './season.js';
import { simulateCompsWeek } from './comps.js';
import { applyTheme } from './ui/theme.js';
import { checkCelebrations } from './ui/fx.js';
import { applyCustomNames } from './names.js';
import { loadImages } from './images.js';
import { checkAchievements } from './achievements.js';
import { ovr } from './player.js';

const root = document.getElementById('app');

let lastTab = null;
function render() {
  const s = app.state;
  applyTheme(s);
  if (!s) {
    if (!app.creator) initCreator();
    root.innerHTML = renderCreator();
    return;
  }
  if (s.phase === 'retired') { root.innerHTML = renderRetired(s); return; }
  if (['prematch', 'match', 'postmatch'].includes(s.phase) && s.match) {
    root.innerHTML = renderMatchScreen();
    mountMatch();
    return;
  }
  if (['prematch', 'match', 'postmatch'].includes(s.phase) && !s.match) s.phase = 'week';
  // sem "piscar": a animação de entrada só acontece quando se muda de separador, e as listas mantêm o scroll
  const keep = [...root.querySelectorAll('.mail-items, .keep-scroll')].map((el) => el.scrollTop);
  root.innerHTML = renderMain();
  root.querySelectorAll('.mail-items, .keep-scroll').forEach((el, i) => { if (keep[i]) el.scrollTop = keep[i]; });
  if (app.tab !== lastTab) {
    lastTab = app.tab;
    root.querySelector('.main-col')?.classList.add('tab-enter');
  }
  setTimeout(checkCelebrations, 200);
  // marcar mensagens como lidas ao abrir o separador
  if (app.tab === 'mensagens') {
    let changed = false;
    for (const m of s.inbox) if (!m.read && m.resolved) { m.read = true; changed = true; }
    if (changed) app.save();
  }
}
app.render = render;
app.afterCelebrations = () => checkBlocking();

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  runAction(el.dataset.action, el, e);
});
// teclado: Enter/Espaço em elementos "botão" que não são <button> (ex.: países do mapa)
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target.closest && e.target.closest('[role="button"][data-action]');
  if (!el || el.tagName === 'BUTTON') return;
  e.preventDefault();
  runAction(el.dataset.action, el, e);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el) runAction(el.dataset.change, el, e);
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  if (el) runAction(el.dataset.input, el, e);
});

applyCustomNames(); // nomes personalizados (antes de qualquer render)
await loadImages(); // patch de imagens (logótipos, troféus, prémios)
app.state = await load();
if (app.state) applyCustomNames(app.state.world);
if (app.state) { ensurePlayer(app.state.player); ensureShop(app.state); ensureSquads(app.state.world); ensureComps(app.state.world, simulateCompsWeek); }
// gravações antigas: as conquistas que já tinhas ficam desbloqueadas sem pop-ups
if (app.state && app.state.player && !app.state.player.achievements) checkAchievements(app.state, null, ovr(app.state.player), true);
render();
checkBlocking();
{
  const msg = sessionStorage.getItem('goalforge-names-msg');
  if (msg) { sessionStorage.removeItem('goalforge-names-msg'); import('./ui/app.js').then(({ toast }) => toast(msg)); }
}
