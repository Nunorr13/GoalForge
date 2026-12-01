// Ecrã de criação do jogador
import { app, register, h, badge, clubName, toast } from './app.js';
import { AVATAR_OPTIONS, NAMES, avatarSvg, defaultAvatar, randomAvatar } from '../avatar.js';
import { NATIONS, POSITIONS, ROLES } from '../data/content.js';
import { newGame, startOffers, acceptOffer } from '../career.js';
import { ovr, BUILDS, bodyModifiers, HEIGHT_MIN, HEIGHT_MAX } from '../player.js';
import { ATTRS } from '../data/content.js';
import { money } from '../utils.js';
import { CLUBS } from '../data/leagues.js';

export function initCreator() {
  app.creator = { step: 1, name: '', nation: 'PT', position: 'PL', foot: 'Direito', height: 180, build: 'normal', avatar: defaultAvatar(), state: null, offers: null };
}

function optLabel(key, val) {
  if (key === 'skin' || key === 'eyeColor' || key === 'hairColor') return `<span class="swatch" style="background:${val}"></span>`;
  return h((NAMES[key] && NAMES[key][val]) || val);
}

export function renderCreator() {
  const c = app.creator;
  if (c.step === 2) return renderStartClub();
  const rows = Object.entries(AVATAR_OPTIONS).map(([k, o]) => `
    <div class="opt-row">
      <span class="small muted">${h(o.label)}</span>
      <button class="btn sm" data-action="av-prev" data-key="${k}" aria-label="Anterior">‹</button>
      <div class="val">${optLabel(k, c.avatar[k])}</div>
      <button class="btn sm" data-action="av-next" data-key="${k}" aria-label="Seguinte">›</button>
    </div>`).join('');

  return `<div class="creator">
    <div class="hero">
      <h1>⚽ Carreira de Futebolista</h1>
      <p class="muted">Cria o teu jogador. Começas com 17 anos e overall 50 — o resto depende de ti.</p>
    </div>
    <div class="grid g2">
      <div class="card">
        <h3>Aparência</h3>
        <div class="avatar-stage" id="avatar-stage">${avatarSvg(c.avatar, { size: 200 })}</div>
        <div style="margin-top:12px">${rows}</div>
        <button class="btn" data-action="av-random" style="margin-top:6px">🎲 Aleatório</button>
      </div>
      <div class="card col">
        <h3>Identidade</h3>
        <label class="col" style="gap:4px"><span class="small muted">Nome do jogador</span>
          <input id="cr-name" data-input="cr-name" maxlength="28" placeholder="Ex.: Joaquim Ferreira" value="${h(c.name)}" /></label>
        <label class="col" style="gap:4px"><span class="small muted">Nacionalidade</span>
          <select data-change="cr-nation">${NATIONS.map((n) => `<option value="${n.id}" ${n.id === c.nation ? 'selected' : ''}>${n.flag} ${h(n.name)}</option>`).join('')}</select></label>
        <div><span class="small muted">Posição</span>
          <div class="pos-grid" style="margin-top:4px">
            ${Object.entries(POSITIONS).map(([id, p]) => `<button class="btn ${id === c.position ? 'sel' : ''}" data-action="cr-pos" data-pos="${id}">${h(p.name)}</button>`).join('')}
          </div>
          <p class="tiny muted" style="margin-top:6px">${posHint(c.position)}</p>
        </div>
        <div><span class="small muted">Pé preferido</span>
          <div class="row" style="margin-top:4px">
            ${['Direito', 'Esquerdo', 'Ambos'].map((f) => `<button class="btn choice ${f === c.foot ? 'sel' : ''}" data-action="cr-foot" data-foot="${f}">${f}</button>`).join('')}
          </div>
        </div>
        <div><span class="small muted">Altura</span>
          <div class="row" style="margin-top:4px;gap:10px"><input type="range" min="${HEIGHT_MIN}" max="${HEIGHT_MAX}" step="1" value="${c.height}" data-input="cr-height" aria-label="Altura em centímetros" style="flex:1"><b id="cr-height-val">${c.height} cm</b></div>
        </div>
        <div><span class="small muted">Estrutura física</span>
          <div class="row" style="margin-top:4px">
            ${Object.entries(BUILDS).map(([id, b]) => `<button class="btn choice ${id === c.build ? 'sel' : ''}" data-action="cr-build" data-build="${id}">${b.name}</button>`).join('')}
          </div>
          <p class="tiny muted" style="margin-top:6px" id="cr-body-fx">${bodyFxText(c)}</p>
        </div>
        <div class="grow"></div>
        <button class="btn primary big" data-action="cr-continue">Continuar →</button>
      </div>
    </div>
  </div>`;
}

// Efeito da altura e da estrutura nos atributos iniciais
function bodyFxText(c) {
  const m = bodyModifiers(c.height, c.build);
  const list = Object.entries(m).map(([k, v]) => `<span class="${v > 0 ? 'green' : 'red'}">${ATTRS[k].short} ${v > 0 ? '+' : ''}${v}</span>`).join(' · ');
  return `${list || 'Sem efeito nos atributos (equilibrado).'} <br>Mais alto = melhor no jogo aéreo e mais forte, mas mais pesado e lento. Leve = rápido e ágil; robusto = forte nos duelos.`;
}

function posHint(pos) {
  return {
    PL: 'Momentos: remates, cabeceamentos e dribles. Contam golos e jogo aéreo.',
    EXT: 'Momentos: dribles, passes e remates. Contam golos, assistências e velocidade.',
    MO: 'Momentos: passes decisivos e remates. Contam assistências e passes-chave.',
    MC: 'Momentos: passes e recuperações. Contam passes-chave e desarmes.',
    LAT: 'Momentos: desarmes, passes e cortes. Contam desarmes e velocidade.',
    DC: 'Momentos: desarmes, cortes e cabeceamentos em bolas paradas. Contam duelos aéreos e jogos sem sofrer.',
  }[pos];
}

function renderStartClub() {
  const c = app.creator;
  const p = c.state.player;
  return `<div class="creator">
    <div class="hero">
      <h1>Escolhe o teu primeiro clube</h1>
      <p class="muted">Três clubes da Segunda Liga Lusa querem apostar em ti. O papel na equipa decide quanto vais jogar — e jogar faz-te evoluir.</p>
    </div>
    <div class="grid g3">
      ${c.offers.map((o) => `<div class="card col">
        <div class="offer">${badge(o.clubId, 44)}<div><b>${h(clubName(o.clubId))}</b><div class="tiny muted">Segunda Liga Lusa · Força ${Math.round(c.state.world.clubRating[o.clubId])}</div></div></div>
        <div class="kv">
          <span>Papel</span><b>${ROLES[o.role].name}</b>
          <span>Salário</span><b>${money(o.wage)}/sem.</b>
          <span>Duração</span><b>${o.years} épocas</b>
          <span>Prémio de assinatura</span><b>${money(o.signingBonus)}</b>
        </div>
        <button class="btn primary" data-action="cr-pick" data-id="${o.id}">Assinar</button>
      </div>`).join('')}
    </div>
    <p class="center" style="margin-top:16px"><button class="btn" data-action="cr-back">← Voltar</button></p>
    <p class="center tiny muted">O teu overall: ${ovr(p)}</p>
  </div>`;
}

function cycle(key, dir) {
  const c = app.creator;
  const vals = AVATAR_OPTIONS[key].values;
  const i = vals.indexOf(c.avatar[key]);
  c.avatar[key] = vals[(i + dir + vals.length) % vals.length];
  app.render();
}

register({
  'av-prev': (d) => cycle(d.key, -1),
  'av-next': (d) => cycle(d.key, 1),
  'av-random': () => { app.creator.avatar = randomAvatar(); app.render(); },
  'cr-pos': (d) => { app.creator.position = d.pos; app.render(); },
  'cr-foot': (d) => { app.creator.foot = d.foot; app.render(); },
  'cr-build': (d) => { app.creator.build = d.build; app.render(); },
  'cr-height': (d, el) => {
    app.creator.height = Number(el.value);
    const v = document.getElementById('cr-height-val'); if (v) v.textContent = `${el.value} cm`;
    const fx = document.getElementById('cr-body-fx'); if (fx) fx.innerHTML = bodyFxText(app.creator);
  },
  'cr-nation': (d, el) => { app.creator.nation = el.value; },
  'cr-name': (d, el) => { app.creator.name = el.value; },
  'cr-continue': () => {
    const c = app.creator;
    if (!c.name.trim()) { toast('Dá um nome ao teu jogador.'); document.getElementById('cr-name').focus(); return; }
    c.state = newGame({ name: c.name.trim(), nation: c.nation, position: c.position, foot: c.foot, height: c.height, build: c.build, avatar: { ...c.avatar } });
    c.offers = startOffers(c.state);
    c.step = 2;
    app.render();
  },
  'cr-back': () => { app.creator.step = 1; app.render(); },
  'cr-pick': (d) => {
    const c = app.creator;
    const offer = c.offers.find((o) => o.id === d.id);
    acceptOffer(c.state, offer);
    app.state = c.state;
    app.creator = null;
    app.tab = 'semana';
    app.save();
    app.render();
    toast(`Assinaste pelo ${CLUBS[offer.clubId].name}!`);
  },
});
