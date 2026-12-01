// Efeitos: sons sintetizados (Web Audio, sem ficheiros), festejo de golo e ecrã de troféu.
import { loadPrefs } from './theme.js';
import { h, app, register, badge, clubName } from './app.js';
import { avatarSvg } from '../avatar.js';
import { CLUBS } from '../data/leagues.js';
import { getTeam } from '../data/nations.js';
import { seasonLabel } from '../season.js';

let ctx = null;
let master = null;
// volume 0-100 (predefinição 70); 0 ou sons desligados = silêncio
export const soundVolume = () => { const v = loadPrefs().volume; return v == null ? 70 : v; };
const soundOn = () => loadPrefs().sound !== false && soundVolume() > 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  // curva quadrática: o controlo soa mais natural ao ouvido
  master.gain.value = (soundVolume() / 100) ** 2 * 1.4;
  return ctx;
}

// Som curto para testar o volume nas Opções
export function previewVolume() {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  tone(ac, 880, 0, 0.15, { type: 'sine', vol: 0.12 });
  tone(ac, 1320, 0.12, 0.2, { type: 'sine', vol: 0.1 });
}

// Ruído branco filtrado = som de multidão
function crowd(ac, { dur = 2.2, freq = 900, q = 0.6, peak = 0.5, attack = 0.12 } = {}) {
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 900));
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  const t = ac.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur);
}

function tone(ac, freq, start, dur, { type = 'triangle', vol = 0.18, to = null } = {}) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  const t = ac.currentTime + start;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function playGoal() {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  crowd(ac, { dur: 2.6, freq: 1100, peak: 0.55 });
  [523, 659, 784, 1047].forEach((f, i) => tone(ac, f, 0.05 + i * 0.09, 0.5, { type: 'square', vol: 0.06 }));
}

export function playConceded() {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  crowd(ac, { dur: 1.6, freq: 320, q: 0.9, peak: 0.35, attack: 0.3 });
  tone(ac, 330, 0, 0.9, { type: 'sawtooth', vol: 0.05, to: 140 });
}

export function playWhistle() {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  tone(ac, 2900, 0, 0.18, { type: 'sine', vol: 0.08 });
  tone(ac, 2900, 0.24, 0.45, { type: 'sine', vol: 0.08 });
}

export function playFanfare() {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  crowd(ac, { dur: 3.2, freq: 1000, peak: 0.4, attack: 0.4 });
  const notes = [[392, 0], [523, 0.18], [659, 0.36], [784, 0.54], [659, 0.8], [784, 0.95], [1047, 1.15]];
  notes.forEach(([f, t]) => { tone(ac, f, t, t >= 1.1 ? 1.2 : 0.3, { type: 'sawtooth', vol: 0.05 }); tone(ac, f / 2, t, t >= 1.1 ? 1.2 : 0.3, { type: 'triangle', vol: 0.06 }); });
}

// ---------- Visuais ----------

function confetti(container, n = 70) {
  const colors = ['#f5c542', '#3ddc84', '#5aa9ff', '#ff5d5d', '#ffffff', 'var(--accent)'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = `${Math.random() * 0.6}s`;
    c.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    c.style.transform = `rotate(${Math.random() * 360}deg)`;
    container.appendChild(c);
  }
}

// Flash grande no ecrã de jogo quando há golo
export function goalFlash(ours, scorer = '') {
  const el = document.createElement('div');
  el.className = `goal-flash ${ours ? 'ours' : 'theirs'}`;
  el.innerHTML = `<div class="goal-flash-text">${ours ? 'GOLO!' : 'Golo sofrido'}</div>${scorer ? `<div class="goal-flash-sub">${h(scorer)}</div>` : ''}`;
  if (ours) confetti(el, 40);
  document.body.appendChild(el);
  const life = ours ? 2200 : 1500;
  setTimeout(() => el.classList.add('out'), life - 350);
  setTimeout(() => el.remove(), life);
  if (ours) playGoal(); else playConceded();
}

// Ecrã de troféu (fila de celebrações em state.celebrations)
export function showCelebration(c) {
  if (document.querySelector('.celebration')) return;
  const el = document.createElement('div');
  el.className = 'celebration';
  el.innerHTML = `<div class="celebration-box">
      <div class="trophy-big">${c.icon || '🏆'}</div>
      <div class="celebration-kicker">${h(c.kicker || 'Parabéns, campeão!')}</div>
      <h1>${h(c.title)}</h1>
      ${c.sub ? `<p>${h(c.sub)}</p>` : ''}
      <button class="btn primary big" data-action="celebration-next">Continuar</button>
    </div>`;
  confetti(el, 110);
  document.body.appendChild(el);
  playFanfare();
}

export function closeCelebration() {
  document.querySelector('.celebration')?.remove();
  galaTimers.forEach(clearTimeout);
  galaTimers = [];
}

// Rufar de tambores antes de abrir o envelope
export function playDrumroll(dur = 1.6) {
  if (!soundOn()) return;
  const ac = audio(); if (!ac) return;
  for (let t = 0; t < dur; t += 0.06) tone(ac, 90 + Math.random() * 20, t, 0.08, { type: 'triangle', vol: 0.05 + (t / dur) * 0.08 });
}

// ---------- Mundial ----------
export function showWcIntro(c) {
  if (document.querySelector('.celebration')) return;
  const el = document.createElement('div');
  el.className = 'celebration wc-intro';
  const team = getTeam(c.nat);
  el.innerHTML = `<div class="wc-box">
      <div class="wc-globe">🌍</div>
      <div class="wc-kicker">O maior espetáculo do mundo</div>
      <h1 class="wc-title">MUNDIAL DE ${c.year}</h1>
      <div class="wc-sub">${c.called ? `Estás convocado pela seleção de ${h(team?.name || '')}. O mundo inteiro vai estar a ver.` : c.qualified ? `A seleção de ${h(team?.name || '')} está no Mundial, mas não foste convocado.` : `A seleção de ${h(team?.name || '')} não se qualificou. Acompanha o torneio nas Competições.`}</div>
      <div class="wc-trophy">🏆</div>
      <button class="btn primary big" data-action="celebration-next">Continuar</button>
    </div>`;
  confetti(el, 90);
  document.body.appendChild(el);
  playFanfare();
}

export function showWcPreview(c) {
  if (document.querySelector('.celebration')) return;
  const el = document.createElement('div');
  el.className = 'celebration wc-preview';
  const t = (id) => `${badge(id, 18)} <b>${h(getTeam(id)?.name || id)}</b>`;
  const pl = (x) => (x ? `<b>${h(x.name)}</b>${x.me ? ' <span class="pill g tiny">Tu</span>' : ''} <span class="tiny">(${h(getTeam(x.teamId)?.name || '')})</span>` : '—');
  el.innerHTML = `<div class="wc-news">
      <div class="wc-news-head"><span>📰 EDIÇÃO ESPECIAL</span><span>Mundial ${c.year}</span></div>
      <h2>Quem vai ganhar o Mundial?</h2>
      <div class="wc-grid">
        <div><h3>⭐ Favoritos</h3>${c.favorites.map((id) => `<div>${t(id)}</div>`).join('')}</div>
        <div><h3>🐴 Podem surpreender</h3>${c.darkHorses.map((id) => `<div>${t(id)}</div>`).join('')}</div>
        <div><h3>👟 Melhor marcador (aposta dos jornalistas)</h3><div>${pl(c.topScorer)}</div></div>
        <div><h3>🌟 Jogador revelação</h3><div>${pl(c.revelation)}</div></div>
      </div>
      <button class="btn primary big" data-action="celebration-next">Que comece o Mundial!</button>
    </div>`;
  document.body.appendChild(el);
}

// ---------- Gala da Bola d'Ouro ----------
let galaTimers = [];
const later = (ms, fn) => galaTimers.push(setTimeout(fn, ms));

function nomineeCard(n, i) {
  const club = CLUBS[n.teamId];
  return `<div class="gala-nominee" style="animation-delay:${0.3 + i * 0.45}s">
    <div class="gala-avatar">${avatarSvg(n.avatar, { size: 110, shirt: club?.c1 || '#888', shirt2: club?.c2 || '#fff' })}</div>
    <b>${h(n.name)}</b>
    <span class="tiny">${badge(n.teamId, 14)} ${h(getTeam(n.teamId)?.name || clubName(n.teamId))}</span>
    <span class="tiny gala-stats">${n.g} golos · ${n.a} assist. · ${Number(n.avg).toFixed(2)}</span>
  </div>`;
}

export function showGala(c) {
  if (document.querySelector('.celebration')) return;
  const winner = c.nominees.find((n) => n.winner);
  const el = document.createElement('div');
  el.className = 'celebration gala';
  el.innerHTML = `<div class="gala-box">
      <div class="celebration-kicker">Gala da Bola d'Ouro · ${seasonLabel(c.year)}</div>
      <h1 class="gala-title">Os 3 finalistas</h1>
      <div class="gala-nominees">${c.nominees.map(nomineeCard).join('')}</div>
      <div class="gala-stage"></div>
      <button class="btn big gala-skip" data-action="celebration-next">Saltar</button>
    </div>`;
  document.body.appendChild(el);
  const stage = el.querySelector('.gala-stage');
  // 1) apresentador
  later(2400, () => {
    stage.innerHTML = `<div class="gala-presenter"><div class="presenter-fig">🤵</div><div class="speech">E o vencedor da Bola d'Ouro é...</div></div>`;
    playDrumroll(1.8);
  });
  // 2) envelope aberto
  later(4600, () => {
    stage.innerHTML = `<div class="gala-paper"><span class="tiny">O vencedor é</span><b>${h(winner.name)}</b></div>`;
    el.querySelectorAll('.gala-nominee').forEach((n, i) => n.classList.toggle(c.nominees[i].winner ? 'won' : 'lost', true));
  });
  // 3) final: o jogador com a bola d'ouro nas mãos, ou regresso normal
  later(6400, () => {
    const box = el.querySelector('.gala-box');
    if (winner.me) {
      const club = CLUBS[winner.teamId];
      box.innerHTML = `<div class="celebration-kicker">Bola d'Ouro ${seasonLabel(c.year)}</div>
        <div class="gala-champion">${avatarSvg(winner.avatar, { size: 190, shirt: club?.c1 || '#888', shirt2: club?.c2 || '#fff' })}<div class="ballon">⚽</div></div>
        <h1>${h(winner.name)}</h1><p>És o melhor jogador do mundo!</p>
        <button class="btn primary big" data-action="celebration-next">Continuar</button>`;
      confetti(el, 120);
      playFanfare();
    } else {
      stage.insertAdjacentHTML('beforeend', `<p class="gala-consolation">Ficaste no pódio — ${h(c.nominees.find((n) => n.me).name)}, para o ano há mais!</p>`);
      el.querySelector('.gala-skip').textContent = 'Continuar';
      el.querySelector('.gala-skip').classList.add('primary');
    }
  });
}

// Mostra a próxima celebração pendente (chamado depois de cada render)
export function checkCelebrations() {
  const list = app.state?.celebrations;
  if (list && list.length && !document.querySelector('.celebration')) ({ gala: showGala, wcintro: showWcIntro, wcpreview: showWcPreview }[list[0].type] || showCelebration)(list[0]);
}

register({
  'celebration-next': () => {
    closeCelebration();
    if (app.state?.celebrations) { app.state.celebrations.shift(); app.save(); }
    setTimeout(() => {
      checkCelebrations();
      // sem mais celebrações: mostra as decisões pendentes (se houver)
      if (!app.state?.celebrations?.length) app.afterCelebrations?.();
    }, 150);
  },
});
