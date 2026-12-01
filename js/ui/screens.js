// Ecrãs principais da carreira
import { app, register, runAction, h, badge, clubName, ratingTag, bar, energyCls, toast, openModal, closeModal } from './app.js';
import { avatarSvg } from '../avatar.js';
import { ATTRS, ATTR_KEYS, POSITIONS, TRAININGS, INTENSITIES, WEEK_DAYS, ROLES, AGENTS, BRANDS, BRAND_CATS, NATIONS } from '../data/content.js';
import { CLUBS, LEAGUES, leagueById } from '../data/leagues.js';
import { ovr, overall, effects, style, weeklyUpkeep, potentialLabel, trainDay, effectivePlan, trainingEnergy, ensurePlayer, careerPhase, CAREER_PHASES } from '../player.js';
import { standings, findFixture, seasonLabel } from '../season.js';
import { createMatch, startChance, form } from '../match.js';
import {
  agentOf, seasonRounds, playerLeague, marketValue, repLabel, reachInfo, negotiate, acceptOffer,
  blockingMessage, COACH_OPTIONS, resolveCoach, eventOptions, resolveEvent, acceptSponsor, rejectMessage,
  fireAgent, requestTransfer, askAgentForOffers, MAX_SPONSORS, prepareWeekQueue, firstTeamFixture, controversy, servePrison, canStartSeason, startNewSeason, retire, sponsorAnnualValue,
} from '../career.js';
import { money, avg, sum, clamp } from '../utils.js';
import { exportSave, importSave, clearSave } from '../storage.js';
import { initCreator } from './creator.js';
import { shopTab } from './shopui.js';
import { newsTab } from './newsui.js';
import { helpTab } from './helpui.js';
import { inboxTab, sponsorPlansHtml, richText } from './inboxui.js';
import { isDerby } from '../news.js';
import { ensureShop } from '../shop.js';
import { ensureSquads } from '../squads.js';
import { compsTab } from './compsui.js';
import { brandLogo } from './logos.js';
import { mediaById, MEDIA_KIND } from '../data/media.js';
import { AWARDS } from '../awards.js';
import { getTeam } from '../data/nations.js';
import { playStyles, mainStyle } from '../playstyle.js';
import { userFixturesThisWeek, summerUserFixture, summerComp, compInfo, simulateCompsWeek, EURO_DEFS } from '../comps.js';
import { ensureComps } from '../season.js';
import { courtQuestion, answerCourt, COURT_TO_WIN } from '../legal.js';
import { loadPrefs, savePrefs, HUD_SIZES, applyHud } from './theme.js';
import { previewVolume } from './fx.js';
import { parseNamesFile, saveCustomNames, clearCustomNames, loadCustomNames, namesTemplate, applyCustomNames } from '../names.js';
import { imgFor, awardKeyOf, imageCounts, importImageFiles, clearImages, imagesTemplate } from '../images.js';
import { ACHIEVEMENTS, rewardText, PERKS } from '../achievements.js';
import { BUILDS, BOOT_BOOSTS } from '../player.js';
import { AVATAR_OPTIONS, NAMES as AV_NAMES } from '../avatar.js';

const TABS = [
  ['semana', '📅 Semana'], ['jogador', '🧍 Jogador'], ['liga', '🏆 Competições'], ['contrato', '📝 Contrato'],
  ['patrocinios', '💼 Patrocínios'], ['bens', '🏠 Bens'], ['noticias', '📰 Notícias'], ['mensagens', '✉️ Mensagens'], ['ajuda', '❓ FAQ'],
];

// ---------- Painel lateral + separadores ----------

function sidebar(s) {
  const p = s.player;
  const club = CLUBS[p.contract.clubId];
  const lg = leagueById(playerLeague(s));
  return `<aside class="sidebar card">
    <button class="avatar-btn" data-action="career" title="Ver estatísticas da carreira">
      ${avatarSvg(p.avatar, { size: 150, shirt: club.c1, shirt2: club.c2 })}
      <span class="avatar-hint">📈 Ver carreira</span>
    </button>
    <div class="row side-id">
      <div class="ovr-badge">${ovr(p)}<small>${p.position}</small></div>
      <div class="col" style="gap:2px;min-width:0"><b class="ellipsis">${h(p.name)}</b>
        <span class="small muted ellipsis">${badge(club.id, 16)} ${h(club.name)}</span>
        <span class="tiny muted ellipsis">${lg.flag} ${h(lg.name)}</span>${p.captain ? '<span class="pill y tiny captain-pill" title="Capitão de equipa: mais entrevistas e mais visibilidade">©️ Capitão</span>' : ''}</div>
    </div>
    <div class="side-stats">
      <div class="side-row"><span>Época</span><b>${seasonLabel(s.world.year)}</b></div>
      <div class="side-row"><span>${s.phase === 'offseason' ? 'Fase' : 'Jornada'}</span><b>${s.phase === 'offseason' ? 'Defeso' : `${Math.min(s.world.week + 1, seasonRounds(s))}/${seasonRounds(s)}`}</b></div>
      <div class="side-row"><span>Idade</span><b>${p.age} anos</b></div>
      <div class="side-row"><span>Dinheiro</span><b class="${p.money < 0 ? 'red' : ''}">${money(p.money)}</b></div>
      <div class="side-bar"><div class="side-row"><span>Energia</span><b>${Math.round(p.energy)}%</b></div>${bar(p.energy, 100, energyCls(p.energy))}</div>
      <div class="side-bar"><div class="side-row"><span>Reputação</span><b>${Math.round(p.reputation)}</b></div>${bar(p.reputation, 100, 'b')}<span class="tiny muted">${repLabel(p.reputation)}</span></div>
    </div>
    <button class="btn sm" data-action="settings">⚙️ Opções</button>
  </aside>`;
}

function tabsNav(s) {
  const unread = s.inbox.filter((m) => !m.read).length;
  const newsUnread = (s.news || []).filter((n) => !n.read).length;
  return `<nav class="tabs">${TABS.map(([id, label]) => {
    const n = id === 'mensagens' ? unread : id === 'contrato' ? s.offers.length : id === 'noticias' ? newsUnread : 0;
    const dot = n ? `<span class="dot ${id === 'noticias' ? 'blue' : ''}">${n > 9 ? '9+' : n}</span>` : '';
    return `<button class="tab ${app.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}">${label}${dot}</button>`;
  }).join('')}</nav>`;
}

export function renderMain() {
  const s = app.state;
  let body = '';
  switch (app.tab) {
    case 'jogador': body = playerTab(s); break;
    case 'liga': body = compsTab(s); break;
    case 'contrato': body = contractTab(s); break;
    case 'patrocinios': body = sponsorsTab(s); break;
    case 'bens': body = shopTab(s); break;
    case 'noticias': body = newsTab(s); break;
    case 'mensagens': body = inboxTab(s); break;
    case 'ajuda': body = helpTab(s); break;
    default: body = s.phase === 'offseason' ? offseasonTab(s) : s.phase === 'prison' ? prisonTab(s) : s.phase === 'freeagent' ? freeAgentTab(s) : weekTab(s);
  }
  return `<div class="shell layout">${sidebar(s)}<main class="main-col">${tabsNav(s)}${body}</main></div>`;
}

// ---------- Semana ----------

function extraGamesHtml(s) {
  const extra = userFixturesThisWeek(s, ovr(s.player));
  if (!extra.length) return '';
  return `<div class="extra-games"><b class="small">Também esta semana (${extra.length} jogo${extra.length > 1 ? 's' : ''} extra):</b>
    ${extra.map((f) => { const opp = f.h === f.teamId ? f.a : f.h; const ci = compInfo(f.compId); return `<div class="row small">${ci.icon} <span class="muted">${h(ci.name)} · ${h(f.roundName || '')}</span> <span class="grow"></span>${f.national ? `${badge(f.teamId, 14)} ` : ''}vs ${badge(opp, 14)} ${h(clubName(opp))}</div>`; }).join('')}
    <p class="tiny yellow">Cada jogo gasta energia — planeia a semana com mais descanso.</p></div>`;
}

function projectEnergy(p, plan) {
  const fx = effects(p);
  let e = p.energy;
  return plan.map((d) => {
    const t = TRAININGS[d.type];
    const before = e;
    if (p.injury) e += (t.rest ? t.energy : 8) + 5 + fx.recovery;
    else if (t.rest) e += t.energy + 5 + fx.recovery;
    else e += trainingEnergy(p, d.intensity) + 5 + fx.recovery;
    e = clamp(e, 0, 100);
    return { before, after: e, risky: !t.rest && !p.injury && before < 45 && d.intensity !== 'leve' };
  });
}

function weekTab(s) {
  const p = s.player;
  const fx = findFixture(s.world, p.contract.clubId, s.world.week);
  const eff = effectivePlan(s.plan);
  const proj = projectEnergy(p, eff.plan);
  const matchEnergy = proj.length ? proj[proj.length - 1].after : p.energy;
  const banners = [];
  if (s.window === 'inverno') banners.push(`<div class="banner"><span>❄️ <b>Janela de inverno aberta</b> — ${s.offers.length} proposta(s). Fecha na jornada ${s.windowEnd + 1}.</span><button class="btn sm" data-action="tab" data-tab="contrato">Ver propostas</button></div>`);
  if (p.injury) banners.push(`<div class="banner y"><span>🚑 Lesionado: <b>${h(p.injury.name)}</b> — ${p.injury.weeks} semana(s) de paragem. Só podes recuperar.</span></div>`);
  if (p.suspended) banners.push(`<div class="banner y"><span>🟥 Estás castigado ${p.suspended > 1 ? `nos próximos ${p.suspended} jogos` : 'no próximo jogo'}.</span></div>`);
  if (p.trialGames > 0) banners.push(`<div class="banner"><span>⭐ O treinador prometeu-te a titularidade nos próximos ${p.trialGames} jogo(s).</span></div>`);
  if (p.money < 0) banners.push(`<div class="banner y"><span>💸 Estás com saldo negativo. Vende bens ou corta despesas com staff.</span><button class="btn sm" data-action="tab" data-tab="bens">Bens</button></div>`);
  const unresolved = s.inbox.filter((m) => !m.resolved && m.kind === 'sponsor').length;
  if (unresolved) banners.push(`<div class="banner"><span>💼 Tens ${unresolved} proposta(s) de patrocínio por responder.</span><button class="btn sm" data-action="tab" data-tab="patrocinios">Ver</button></div>`);

  let nextMatch = '<p class="muted">Sem jogo esta semana.</p>';
  if (fx) {
    const tr = s.world.clubRating[p.contract.clubId], or = s.world.clubRating[fx.opp];
    const diff = or - tr;
    const nM = `${diff >= 3 ? 4 : 3}-${diff >= 8 ? 7 : diff >= 3 ? 6 : 5}`; // intervalo provável (sempre entre 3 e 7)
    const sc = p.injury ? 0 : startChance(p, matchEnergy);
    const derbyTag = isDerby(fx.h, fx.a) ? '<span class="pill r">🔥 Dérbi</span>' : '';
    const tag = derbyTag + (diff >= 8 ? '<span class="pill r">Jogo muito difícil</span>' : diff >= 3 ? '<span class="pill y">Jogo grande</span>' : diff <= -5 ? '<span class="pill g">Favoritos</span>' : '<span class="pill">Equilibrado</span>');
    nextMatch = `
      <div class="row between">
        <div class="row">${badge(fx.h, 36)}<b>${h(clubName(fx.h))}</b></div>
        <span class="muted">vs</span>
        <div class="row"><b>${h(clubName(fx.a))}</b>${badge(fx.a, 36)}</div>
      </div>
      <div class="row" style="margin-top:10px">${tag}<span class="pill">${fx.home ? '🏟️ Em casa' : '✈️ Fora'}</span><span class="pill">Força: ${Math.round(tr)} vs ${Math.round(or)}</span></div>
      <div class="kv" style="margin-top:10px">
        <span>O teu papel</span><b>${ROLES[p.contract.role].name}</b>
        <span>Hipótese de ser titular</span><b class="${sc >= 0.7 ? 'green' : sc >= 0.4 ? 'yellow' : 'red'}">${p.injury ? 'Lesionado' : p.suspended ? 'Castigado' : `${Math.round(sc * 100)}%`}</b>
        <span>Momentos decisivos (se titular)</span><b>${nM}</b>
      </div>`;
  }

  const days = s.plan.map((d, i) => {
    const t = TRAININGS[d.type];
    const pr = proj[i];
    return `<div class="day">
      <b class="small">${WEEK_DAYS[i]}</b>
      <select data-change="plan-type" data-i="${i}" aria-label="Treino de ${WEEK_DAYS[i]}">${Object.entries(TRAININGS).map(([id, tt]) => `<option value="${id}" ${id === d.type ? 'selected' : ''}>${tt.icon} ${tt.name}</option>`).join('')}</select>
      <select class="int" data-change="plan-int" data-i="${i}" ${t.rest ? 'disabled' : ''} aria-label="Intensidade de ${WEEK_DAYS[i]}">${Object.entries(INTENSITIES).map(([id, it]) => `<option value="${id}" ${id === d.intensity ? 'selected' : ''}>${it.name}</option>`).join('')}</select>
      <div class="en">${Math.round(pr.before)}→<b>${Math.round(pr.after)}</b>%${pr.risky ? '<div class="warn">⚠ risco lesão</div>' : ''}</div>
    </div>`;
  }).join('');

  const lw = s.lastWeek ? weekSummary(s.lastWeek) : '<p class="muted small">Ainda não treinaste esta época.</p>';
  const lm = s.lastMatch ? lastMatchCard(s.lastMatch) : '<p class="muted small">Ainda sem jogos.</p>';

  return `${banners.join('')}
  <div class="grid g2">
    <div class="card"><h3>Próximo jogo · Jornada ${s.world.week + 1}</h3>${s.firstTeamCall ? `<div class="banner" style="margin-bottom:10px"><span>⬆️ Esta semana jogas pela <b>equipa principal</b>: ${badge(s.firstTeamCall, 16)} ${h(clubName(s.firstTeamCall))}</span></div>` : ''}${nextMatch}${extraGamesHtml(s)}</div>
    <div class="card"><h3>Estado</h3>
      <div class="kv">
        <span>Energia</span><b>${Math.round(p.energy)}%</b>
        <span>Forma (últimos jogos)</span><span class="form-chips">${p.recentRatings.slice(-5).map((r) => ratingTag(r)).join('') || '<span class="muted">–</span>'}</span>
        <span>Relação com o treinador</span><b>${Math.round(p.coachRelation)}/100</b>
        <span>Adeptos</span><b>${Math.round(p.fans)}/100</b>
        <span>Reputação</span><b>${Math.round(p.reputation)} · ${repLabel(p.reputation)}</b>
        <span>Época</span><b>${p.season.apps} jogos · ${p.season.goals} golos · ${p.season.assists} assist.</b>
      </div>
    </div>
  </div>
  <div class="card" style="margin-top:14px">
    <div class="row between"><h3>Plano de treino da semana</h3>
    </div>
    ${presetsHtml(s)}
    <p class="tiny muted">Treinar faz evoluir, mas cansa. Treinar com menos de 45% de energia arrisca lesões, e com pouca energia rendes menos no jogo e o treinador pode deixar-te no banco.</p>
    ${eff.capped ? '<div class="banner y" style="margin:6px 0"><span>⚠ Sem nenhum dia de <b>Descanso</b> ou <b>Recuperação</b>, os treinos <b>intensos</b> contam como <b>normais</b>. O corpo precisa de recuperar para aguentar a carga máxima.</span></div>' : ''}
    ${days}
    <div class="day matchday"><b class="small">Sábado</b><div class="row between"><span>⚽ Dia de jogo — energia prevista: <b class="${matchEnergy >= 65 ? 'green' : matchEnergy >= 45 ? 'yellow' : 'red'}">${Math.round(matchEnergy)}%</b></span>
      <button class="btn primary big" data-action="play-week">▶ Treinar e ir para o jogo</button></div></div>
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card"><h3>Treino da semana passada</h3>${lw}</div>
    <div class="card"><h3>Último jogo</h3>${lm}</div>
  </div>`;
}

function weekSummary(days) {
  const gains = {};
  for (const d of days) for (const [k, v] of Object.entries(d.gains || {})) gains[k] = (gains[k] || 0) + v;
  const inj = days.find((d) => d.injury);
  const gainsTxt = Object.entries(gains).filter(([, v]) => v > 0.005).map(([k, v]) => `<span class="pill g">${ATTRS[k].short} +${v.toFixed(2)}</span>`).join(' ');
  return `<div class="row">${gainsTxt || '<span class="muted small">Sem ganhos de atributos.</span>'}</div>
    ${inj ? `<p class="red small" style="margin-top:8px">🚑 Lesão no treino de ${inj.day}: ${h(inj.injury.name)}</p>` : ''}`;
}

function lastMatchCard(m) {
  const us = m.home ? m.clubId : m.oppId, them = m.home ? m.oppId : m.clubId;
  const gh = m.home ? m.score.us : m.score.them, ga = m.home ? m.score.them : m.score.us;
  const status = { titular: 'Titular', suplente: 'Saiu do banco', banco: 'Não saiu do banco', lesionado: 'Lesionado', castigado: 'Castigado' }[m.status];
  return `<div class="row between"><div class="row">${badge(us, 24)} ${h(clubName(us))}</div><b style="font-size:1.3rem">${gh} - ${ga}</b><div class="row">${h(clubName(them))} ${badge(them, 24)}</div></div>
    <div class="kv" style="margin-top:8px">
      <span>Participação</span><b>${status}${m.minutes ? ` (${m.minutes}')` : ''}</b>
      <span>Nota</span><span>${ratingTag(m.rating)}</span>
      <span>Golos / Assist.</span><b>${m.stats.goals} / ${m.stats.assists}</b>
      <span>Rendimento semanal líquido</span><b class="${m.net >= 0 ? 'green' : 'red'}">${money(m.net)}</b>
    </div>`;
}

const PRESETS = {
  equilibrado: (k) => [['descanso', 'normal'], [k[0], 'normal'], [k[1], 'normal'], [k[2], 'normal'], ['recuperacao', 'leve']],
  intenso: (k) => [['descanso', 'normal'], [k[0], 'intensa'], [k[1], 'intensa'], [k[2], 'normal'], ['recuperacao', 'leve']],
  leve: (k) => [['recuperacao', 'leve'], [k[0], 'leve'], [k[1], 'normal'], ['descanso', 'normal'], ['recuperacao', 'leve']],
};
const ATTR_TRAINING = { rem: 'finalizacao', pas: 'passe', dri: 'drible', vel: 'velocidade', fis: 'fisico', def: 'defesa', cab: 'aereo' };

function keyTrainings(p) {
  const out = [];
  for (const [k] of Object.entries(POSITIONS[p.position].weights).sort((a, b) => b[1] - a[1])) {
    const t = ATTR_TRAINING[k];
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

// ---------- Jogador ----------

// Carta do jogador (estilo cartas de futebol): overall, posição, seleção, clube, foto e atributos por baixo
function cardTier(o) { return o >= 90 ? 'icon' : o >= 80 ? 'gold-rare' : o >= 75 ? 'gold' : o >= 65 ? 'silver' : 'bronze'; }
function playerCard(s) {
  const p = s.player;
  const club = CLUBS[p.contract.clubId];
  const nation = NATIONS.find((n) => n.id === p.nation);
  const o = ovr(p);
  const boost = p.bootBoost?.applied || {};
  const stat = (k) => `<div class="fut-stat"><b>${Math.floor(p.attrs[k])}${boost[k] ? `<small>(+${boost[k]})</small>` : ''}</b><span>${ATTRS[k].short}</span></div>`;
  return `<div class="fut-card ${cardTier(o)}">
    <div class="fut-shine"></div>
    <div class="fut-head">
      <div class="fut-ovr">${o}</div>
      <div class="fut-pos">${p.position}</div>
      <div class="fut-flag" title="${h(nation.name)}">${imgFor('club', `nat_${p.nation}`) ? `<img src="${h(imgFor('club', `nat_${p.nation}`))}" alt="">` : nation.flag}</div>
      <div class="fut-club" title="${h(club.name)}">${badge(club.id, 30)}</div>
    </div>
    <div class="fut-photo">${avatarSvg(p.avatar, { size: 150, shirt: club.c1, shirt2: club.c2 })}</div>
    <div class="fut-name">${h(p.name)}</div>
    <div class="fut-stats">${['vel', 'rem', 'pas', 'dri', 'def', 'fis', 'cab', 'res'].map(stat).join('')}</div>
    <div class="fut-foot">${p.height || 180} cm · ${BUILDS[p.build || 'normal'].name} · Pé ${p.foot.toLowerCase()}</div>
  </div>`;
}

function achievementsHtml(p) {
  const got = p.achievements || {};
  const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
  return `<div class="card" style="margin-top:14px">
    <h3>🏅 Conquistas <span class="tiny muted">${n}/${ACHIEVEMENTS.length}</span></h3>
    <div class="ach-grid">${ACHIEVEMENTS.map((a) => `<div class="ach ${got[a.id] ? 'got' : ''}" title="${h(a.desc)}"><span class="ach-ic">${got[a.id] ? a.icon : '🔒'}</span><b>${h(a.name)}</b><span class="tiny muted">${h(a.desc)}${got[a.id] ? ` · ${seasonLabel(got[a.id].year)}` : ''}</span>${a.reward ? `<span class="tiny ach-rew">🎁 ${h(rewardText(a.reward))}</span>` : ''}</div>`).join('')}</div>
    ${Object.keys(p.perks || {}).length ? `<p class="small" style="margin-top:8px">⭐ Perks ativos: ${Object.keys(p.perks).map((k) => `<span class="pill g" title="${h(PERKS[k])}">${h(PERKS[k])}</span>`).join(' ')}</p>` : ''}
  </div>`;
}

// Mudar o visual: cabelo, barba, sobrancelhas e boca. Pele, olhos e tipo de cara ficam como na criação.
const LOOK_LOCKED = ['skin', 'face', 'eyes', 'eyeColor'];
function lookModalHtml(p) {
  const club = CLUBS[p.contract.clubId];
  const lbl = (k, v) => (k === 'hairColor' ? `<span class="swatch" style="background:${v}"></span>` : h((AV_NAMES[k] && AV_NAMES[k][v]) || v));
  const rows = Object.entries(AVATAR_OPTIONS).filter(([k]) => !LOOK_LOCKED.includes(k)).map(([k, o]) => `<div class="opt-row"><span class="small muted">${h(o.label)}</span>
    <button class="btn sm" data-action="look-cycle" data-key="${k}" data-dir="-1" aria-label="Anterior">‹</button><div class="val">${lbl(k, p.avatar[k])}</div>
    <button class="btn sm" data-action="look-cycle" data-key="${k}" data-dir="1" aria-label="Seguinte">›</button></div>`).join('');
  return `<h2>✂️ Mudar o visual</h2>
    <div class="row" style="gap:16px;align-items:flex-start;flex-wrap:wrap">
      <div class="avatar-stage">${avatarSvg(p.avatar, { size: 160, shirt: club.c1, shirt2: club.c2 })}</div>
      <div class="col grow">${rows}<p class="tiny muted">O tom de pele, os olhos e o tipo de cara não podem ser alterados.</p></div>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn primary" data-action="close-modal">Feito</button></div>`;
}

function playerTab(s) {
  const p = s.player;
  const club = CLUBS[p.contract.clubId];
  const w = POSITIONS[p.position].weights;
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  const nation = NATIONS.find((n) => n.id === p.nation);
  return `<div class="grid g2 player-grid">
    <div class="card row card-wrap" style="align-items:flex-start;gap:18px">
      <div class="col" style="align-items:center;gap:8px">${playerCard(s)}<button class="btn sm" data-action="look-open">✂️ Mudar visual</button></div>
      <div class="col grow">
        <h2>${h(p.name)}</h2>
        <div class="row"><span class="ovr-badge">${ovr(p)}<small>OVERALL</small></span>
          <div class="col" style="gap:2px"><b>${POSITIONS[p.position].name}</b><span class="small muted">${nation.flag} ${h(nation.name)} · Pé ${p.foot.toLowerCase()}</span></div></div>
        <div class="kv">
          <span>Altura / estrutura</span><b>${p.height || 180} cm · ${BUILDS[p.build || 'normal'].name}</b>
          ${p.bootBoost ? `<span>Chuteiras</span><b>👟 ${Object.entries(p.bootBoost.applied).filter(([, v]) => v > 0).map(([k, v]) => `${ATTRS[k].short} +${v}`).join(' · ')}</b>` : ''}
          <span>Idade</span><b>${p.age}</b>
          <span>Potencial</span><b>${potentialLabel(p)}</b>
          <span>Fase da carreira</span><b title="${h(careerPhase(p.age).desc)}">${careerPhase(p.age).icon} ${careerPhase(p.age).name}</b>
          <span>Valor de mercado</span><b>${money(marketValue(p))}</b>
          <span>Reputação</span><b>${Math.round(p.reputation)} · ${repLabel(p.reputation)}</b>
          <span>Carisma</span><b>${style(p)}/100</b>
          <span>Internacionalizações</span><b>${p.caps} (${p.intGoals} golos)</b>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>Atributos <span class="tiny muted" style="text-transform:none">(amarelo = mais importantes para a posição)</span></h3>
      ${ATTR_KEYS.map((k) => { const bb = p.bootBoost?.applied?.[k] || 0; return `<div class="attr-row"><span class="${top.includes(k) ? 'key-attr' : ''}">${ATTRS[k].name}</span>${bar(p.attrs[k], 99, p.attrs[k] >= 80 ? '' : p.attrs[k] >= 60 ? 'b' : 'y')}<b>${Math.floor(p.attrs[k])}${bb > 0 ? `<span class="boot-bonus" title="Bónus das chuteiras">(+${bb})</span>` : ''}</b></div>`; }).join('')}
      <p class="tiny muted" style="margin-top:10px">O overall é a média ponderada dos atributos segundo a posição. Treinos e minutos em jogo fazem subir; a partir dos 30 anos começa o declínio físico.</p>
    </div>
  </div>
  ${achievementsHtml(p)}`;
}

// Presets de treino: até 3 planos guardados pelo jogador (ex.: finalização, geral, recuperação)
const PRESET_ICONS = ['🎯', '⚖️', '🧊'];
function presetsHtml(s) {
  const list = s.planPresets || [null, null, null];
  const same = (pr) => pr && pr.plan.length === s.plan.length && pr.plan.every((x, i) => x.type === s.plan[i].type && x.intensity === s.plan[i].intensity);
  return `<div class="presets">${[0, 1, 2].map((i) => {
    const pr = list[i];
    if (!pr) return `<div class="preset empty"><span class="tiny muted">Preset ${i + 1} vazio</span><button class="btn sm" data-action="preset-save-ask" data-i="${i}">💾 Guardar plano atual</button></div>`;
    const active = same(pr);
    const summary = pr.plan.map((x) => TRAININGS[x.type]?.icon || '•').join('');
    return `<div class="preset ${active ? 'active' : ''}">
      <button class="preset-main" data-action="preset-load" data-i="${i}" title="Aplicar este plano">${PRESET_ICONS[i]} <b>${h(pr.name)}</b><span class="tiny">${summary}</span>${active ? '<span class="pill g tiny">Em uso</span>' : ''}</button>
      <div class="row preset-tools"><button class="btn sm" data-action="preset-save-ask" data-i="${i}" title="Substituir pelo plano atual">💾</button><button class="btn sm" data-action="preset-del" data-i="${i}" title="Apagar">✕</button></div>
    </div>`;
  }).join('')}</div>
  <p class="tiny muted" style="margin:-2px 0 8px">Monta a semana abaixo e guarda-a num dos 3 presets (ex.: finalização, geral, recuperação). Depois basta um clique para a aplicar.</p>`;
}

// ---------- Contrato & Agente ----------

function offerCard(s, o) {
  const lg = leagueById(s.world.clubLeague[o.clubId]);
  const agent = agentOf(s.player);
  return `<div class="card col ${o.renewal ? 'hl' : ''}">
    <div class="offer">${badge(o.clubId, 40)}<div><b>${h(clubName(o.clubId))}</b><div class="tiny muted">${lg.flag} ${h(lg.name)} · Força ${Math.round(s.world.clubRating[o.clubId])}${o.renewal ? ' · <span class="green">Renovação</span>' : ''}${o.promotion ? ' · <span class="green">⬆️ Promoção à equipa principal</span>' : ''}</div>${lastPosition(s, o.clubId) ? `<div class="tiny">📍 Época passada: ${h(lastPosition(s, o.clubId))}</div>` : ''}</div></div>
    <div class="kv">
      <span>Papel prometido</span><b>${ROLES[o.role].name}</b>
      <span>Salário bruto</span><b>${money(o.wage)}/sem.</b>
      <span>Líquido (após agente)</span><b>${money(o.wage * (1 - agent.commission))}/sem.</b>
      <span>Duração</span><b>${o.years} época(s)</b>
      <span>Prémio de assinatura</span><b>${money(o.signingBonus)}</b>
      ${o.fee ? `<span>Valor da transferência</span><b>${money(o.fee)}</b>` : ''}
    </div>
    <div class="row">
      <button class="btn primary" data-action="offer-accept" data-id="${o.id}">Aceitar</button>
      <button class="btn" data-action="offer-negotiate" data-id="${o.id}" ${o.negotiated || agent.level === 0 ? 'disabled' : ''} title="${agent.level === 0 ? 'Precisas de um agente para negociar' : ''}">🤝 Negociar</button>
      <button class="btn danger" data-action="offer-reject" data-id="${o.id}">Recusar</button>
    </div>
  </div>`;
}

function contractTab(s) {
  const p = s.player;
  const c = p.contract;
  const agent = agentOf(p);
  const reach = reachInfo(s);
  const windowTxt = s.window === 'inverno' ? '❄️ Janela de inverno aberta' : s.window === 'verao' ? '☀️ Janela de verão aberta' : 'Mercado fechado — abre a meio da época (inverno) e no fim (verão).';
  return `<div class="grid g2">
    <div class="card">
      <h3>Contrato atual</h3>
      <div class="offer" style="margin-bottom:10px">${badge(c.clubId, 44)}<div><b>${h(clubName(c.clubId))}</b><div class="tiny muted">Força ${Math.round(s.world.clubRating[c.clubId])}</div></div></div>
      <div class="kv">
        <span>Papel</span><b>${ROLES[c.role].name}</b>
        <span>Salário</span><b>${money(c.wage)}/sem.</b>
        <span>Comissão do agente</span><b>${Math.round(agent.commission * 100)}% (${money(c.wage * agent.commission)}/sem.)</b>
        <span>Fim de contrato</span><b>${seasonLabel(c.endYear)}</b>
        <span>Relação com o treinador</span><b>${Math.round(p.coachRelation)}/100</b>
      </div>
      <div class="row" style="margin-top:12px">
        ${p.transferRequest ? '<span class="pill y">Pedido de transferência ativo</span>' : '<button class="btn" data-action="transfer-request">Pedir transferência</button>'}
      </div>
      <p class="tiny muted" style="margin-top:8px">Pedir transferência traz mais propostas na próxima janela, mas piora a relação com o treinador e com os adeptos.</p>
    </div>
    <div class="card">
      <h3>Mercado</h3>
      <p>${windowTxt}</p>
      <div class="kv">
        <span>Clubes ao teu alcance</span><b>até força ~${Math.round(reach.max)}</b>
        <span>Limitado pela reputação</span><b>${Math.round(reach.byRep)}</b>
        <span>Limitado pelo teu nível</span><b>${Math.round(reach.bySkill)}</b>
        <span>Salto máximo desde o teu clube</span><b>${Math.round(reach.byJump)}</b>
      </div>
      <p class="tiny muted" style="margin-top:8px">O valor mais baixo é o que conta. Grandes épocas (nota média alta) aumentam o salto possível, e um agente melhor abre portas.</p>
    </div>
  </div>
  ${s.offers.length ? `<h2 style="margin-top:16px">Propostas (${s.offers.length})</h2><div class="grid g3">${s.offers.map((o) => offerCard(s, o)).join('')}</div>` : ''}
  <h2 style="margin-top:18px">O teu agente</h2>
  <div class="card col ${agent.level ? 'hl' : ''}" style="max-width:520px">
    ${agent.level ? `<div class="row between"><b>🤝 ${h(agent.name)}</b><span class="pill g">Atual</span></div>
      <p class="small muted">${h(agent.desc)}</p>
      <div class="kv small">
        <span>Comissão</span><b>${Math.round(agent.commission * 100)}%</b>
        <span>Salários</span><b>+${Math.round((agent.wageMult - 1) * 100)}%</b>
        <span>Patrocínios</span><b>+${Math.round((agent.sponsorMult - 1) * 100)}%</b>
        ${p.agentDeal?.until ? `<span>Contrato até</span><b>${seasonLabel(p.agentDeal.until)}</b>` : ''}
      </div>
      <button class="btn danger sm" data-action="agent-fire">Dispensar agente</button>`
    : '<b>Sem agente</b><p class="small muted">Ficas com tudo o que ganhas, mas poucos clubes sabem que existes e não podes negociar propostas.</p>'}
  </div>
  <p class="small muted" style="margin-top:8px">Não és tu que escolhes o agente, e não sabes quem anda atento a ti. Quando a tua reputação chamar a atenção de alguém, recebes nas Mensagens o aviso <b>"Um agente está de olho em ti"</b> — e, mais tarde, a proposta dele. Agentes melhores ficam com mais comissão, mas trazem mais propostas, clubes melhores e salários mais altos.</p>`;
}

// ---------- Patrocínios ----------

function sponsorsTab(s) {
  const p = s.player;
  const agent = agentOf(p);
  const pending = s.inbox.filter((m) => m.kind === 'sponsor' && !m.resolved);
  const weeks = seasonRounds(s);
  const active = p.sponsors.map((sp) => {
    const b = BRANDS.find((x) => x.id === sp.brandId);
    const planTxt = { semanal: 'Semanal', mensal: 'Mensal', anual: 'Anual', entrada: 'Entrada + mensal' }[sp.plan];
    return `<tr><td><span class="brand-cell">${brandLogo(b.id, 30)}<span><b>${h(b.name)}</b> <span class="tiny muted">${BRAND_CATS[b.cat]}</span></span></span></td><td>${planTxt}</td><td class="num">${money(sp.annual)}/época</td><td class="num">${seasonLabel(sp.endYear)}</td><td class="num">${sp.minRep}</td><td class="num">${controversyTag(b.controversy || 0)}</td></tr>`;
  }).join('');
  return `<div class="grid g2">
    <div class="card"><h3>Imagem</h3>
      <div class="kv">
        <span>Carisma</span><b>${style(p)}/100</b>
        <span>Reputação</span><b>${Math.round(p.reputation)}</b>
        <span>Valor estimado de um patrocínio</span><b>~${money(sponsorAnnualValue(s, { prestige: 1 }))}/época</b>
        <span>Comissão do agente</span><b>${Math.round(agent.commission * 100)}%</b>
        <span>Controvérsia total</span><b>${controversyTag(controversy(p))}</b>
      </div>
      ${controversy(p) ? `<p class="tiny ${controversy(p) > 60 ? 'red' : 'yellow'}" style="margin-top:6px">Patrocínios polémicos baixam a relação com os adeptos e tornam os clubes de topo mais desconfiados (menos propostas e menor alcance).</p>` : ''}
      <p class="tiny muted" style="margin-top:8px">Mais carisma (carros, casa, relógios, gestor de imagem) e mais reputação = mais propostas e mais valiosas. As marcas de luxo exigem carisma mínimo.</p>
    </div>
    <div class="card"><h3>Como funcionam os pagamentos</h3>
      <p class="small"><b>Semanal</b> — dinheiro certo todas as semanas.</p>
      <p class="small"><b>Mensal</b> — +3% no total, pago a cada 4 semanas.</p>
      <p class="small"><b>Anual</b> — +12% no total, mas só recebes no fim da época (e perdes tudo se a marca rescindir antes).</p>
      <p class="small"><b>Entrada + mensal</b> — recebes 35% de todo o contrato já, o resto mensalmente, mas o total é 8% menor. Protege-te se a reputação cair.</p>
    </div>
  </div>
  ${pending.length ? `<h2 style="margin-top:16px">Propostas pendentes</h2>${pending.map((m) => sponsorOfferHtml(s, m)).join('')}` : ''}
  <div class="card" style="margin-top:14px"><h3>Patrocínios ativos (${p.sponsors.length}/${MAX_SPONSORS})</h3>
    <p class="tiny muted">Máximo de ${MAX_SPONSORS} patrocinadores e apenas uma marca por categoria (não podes ter duas marcas de chuteiras, por exemplo).</p>
    ${active ? `<table><thead><tr><th>Marca</th><th>Plano</th><th class="num">Valor</th><th class="num">Até</th><th class="num">Rep. mín.</th><th class="num">Controvérsia</th></tr></thead><tbody>${active}</tbody></table>` : '<p class="muted small">Ainda sem patrocínios. Joga bem e trabalha a tua imagem.</p>'}
  </div>`;
}

export function controversyTag(c) {
  const cls = c >= 50 ? 'r' : c >= 25 ? 'y' : c > 0 ? '' : 'g';
  return `<span class="pill ${cls} tiny">${c ? `${c}%` : 'Nenhuma'}</span>`;
}

function sponsorOfferHtml(s, m) {
  return `<div class="msg unread"><div class="brand-cell">${brandLogo(m.data?.brandId, 36)}<b>${h(m.title)}</b></div><p class="small">${richText(m.body)}</p>${sponsorPlansHtml(m)}</div>`;
}

// ---------- Carreira (abre ao clicar na foto) ----------

export function careerModalHtml(s) {
  const p = s.player;
  const club = CLUBS[p.contract.clubId];
  const nation = NATIONS.find((n) => n.id === p.nation);
  const all = [...p.history];
  const cur = p.season;
  if (cur.apps) all.push({ year: s.world.year, clubId: p.contract.clubId, leagueId: playerLeague(s), apps: cur.apps, goals: cur.goals, assists: cur.assists, tackles: cur.tackles, aerials: cur.aerials, cleanSheets: cur.cleanSheets, avgRating: cur.ratings.length ? avg(cur.ratings) : null, ovr: ovr(p), current: true });
  const tot = { apps: sum(all.map((x) => x.apps)), goals: sum(all.map((x) => x.goals)), assists: sum(all.map((x) => x.assists)), clean: sum(all.map((x) => x.cleanSheets || 0)) };
  const rated = all.filter((x) => x.avgRating);
  const best = rated.length ? rated.reduce((a, b) => (b.avgRating > a.avgRating ? b : a)) : null;
  // média total da carreira (ponderada pelos jogos de cada época)
  const ratedApps = rated.reduce((t, x) => t + x.apps, 0);
  const careerAvg = ratedApps ? rated.reduce((t, x) => t + x.avgRating * x.apps, 0) / ratedApps : null;
  const ctx = { charisma: style(p) };
  const styles = playStyles(p, ctx);
  const ms = mainStyle(p, ctx);
  app.ui.shelfPage = 0;
  return `<div class="row between"><h2>📈 Carreira de ${h(p.name)}</h2><button class="btn sm" data-action="close-modal">✕</button></div>
  <div class="career-head">
    <div class="avatar-stage">${avatarSvg(p.avatar, { size: 130, shirt: club.c1, shirt2: club.c2 })}</div>
    <div class="col grow">
      <div class="row"><span class="ovr-badge">${ovr(p)}<small>OVERALL</small></span>
        <div class="col" style="gap:2px"><b>${POSITIONS[p.position].name}</b><span class="small muted">${nation.flag} ${h(nation.name)} · Pé ${p.foot.toLowerCase()} · ${p.age} anos</span></div></div>
      <div class="kv">
        <span>Clube atual</span><b>${badge(club.id, 16)} ${h(club.name)}</b>
        <span>Valor de mercado</span><b>${money(marketValue(p))}</b>
        <span>Reputação</span><b>${Math.round(p.reputation)} · ${repLabel(p.reputation)}</b>
        <span>Potencial</span><b>${potentialLabel(p)}</b>
        <span>Carisma</span><b>${style(p)}/100</b>
        <span>Estilo de jogador</span><b>${ms.icon} ${h(ms.name)}</b>
      </div>
      ${styles.length > 1 ? `<div class="style-chips">${styles.slice(1).map((x) => `<span class="pill tiny" title="${h(x.req)}">${x.icon} ${h(x.name)}</span>`).join('')}</div>` : ''}
    </div>
  </div>
  <div class="grid g4" style="margin-top:12px">
    <div class="stat-box"><b>${tot.apps}</b><span>Jogos</span></div>
    <div class="stat-box"><b>${tot.goals}</b><span>Golos</span></div>
    <div class="stat-box"><b>${tot.assists}</b><span>Assistências</span></div>
    <div class="stat-box"><b>${p.caps}</b><span>Internacionalizações</span></div>
    <div class="stat-box"><b>${tot.clean}</b><span>Jogos sem sofrer</span></div>
    <div class="stat-box"><b>${p.trophies.length}</b><span>Troféus</span></div>
    <div class="stat-box"><b>${best ? best.avgRating.toFixed(2) : '–'}</b><span>Melhor nota média${best ? ` (${seasonLabel(best.year)})` : ''}</span></div>
    <div class="stat-box"><b>${money(p.careerEarnings)}</b><span>Ganhos na carreira</span></div>
    <div class="stat-box"><b>${careerAvg ? careerAvg.toFixed(2) : '–'}</b><span>Média total da carreira</span></div>
  </div>
  ${trophySummary(p)}
  <h3 style="margin-top:14px">🏆 Estante de troféus</h3>
  ${trophyShelf(s)}
  <h3 style="margin-top:14px">Por temporada</h3>
  <div style="overflow:auto"><table><thead><tr><th>Época</th><th>Clube</th><th>Liga</th><th class="num">OVR</th><th class="num">Jogos</th><th class="num">Golos</th><th class="num">Assist.</th><th class="num">Desarmes</th><th class="num">Aéreos</th><th class="num">S/ sofrer</th><th class="num">Nota</th></tr></thead>
  <tbody>${all.map((x) => `<tr class="${x.current ? 'me' : ''}"><td>${seasonLabel(x.year)}${x.partial ? ' <span class="tiny muted">(até inverno)</span>' : ''}${x.current ? ' <span class="tiny muted">(atual)</span>' : ''}</td><td>${badge(x.clubId, 16)} ${h(clubName(x.clubId))}</td><td>${h(leagueById(x.leagueId).name)}</td><td class="num">${x.ovr}</td><td class="num">${x.apps}</td><td class="num">${x.goals}</td><td class="num">${x.assists}</td><td class="num">${x.tackles}</td><td class="num">${x.aerials}</td><td class="num">${x.cleanSheets || 0}</td><td class="num">${x.avgRating ? ratingTag(x.avgRating) : '–'}</td></tr>`).join('') || '<tr><td colspan="11" class="muted">Sem jogos ainda.</td></tr>'}</tbody></table></div>
  ${nationalSeasonsHtml(s)}
  ${['week', 'offseason', 'freeagent'].includes(s.phase) ? '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn danger" data-action="retire-ask1">🏁 Retirar-me</button></div>' : ''}`;
}

// Seleção: jogos, golos, assistências e nota por época
function nationalSeasonsHtml(s) {
  const p = s.player;
  const rows = Object.entries(p.natSeasons || {}).sort((a, b) => a[0] - b[0]);
  const tracked = rows.reduce((t, [, x]) => t + x.apps, 0);
  const nation = NATIONS.find((n) => n.id === p.nation);
  if (!rows.length && !p.caps) return `<h3 style="margin-top:14px">${nation.flag} Pela seleção</h3><p class="small muted">Ainda não foste chamado à seleção.</p>`;
  return `<h3 style="margin-top:14px">${nation.flag} Pela seleção</h3>
  <div style="overflow:auto"><table><thead><tr><th>Época</th><th>Seleção</th><th class="num">Jogos</th><th class="num">Golos</th><th class="num">Assist.</th><th class="num">Nota</th></tr></thead>
  <tbody>${rows.map(([y, x]) => `<tr><td>${seasonLabel(Number(y))}</td><td>${h(getTeam(x.team)?.name || nation.name)}</td><td class="num">${x.apps}</td><td class="num">${x.goals}</td><td class="num">${x.assists}</td><td class="num">${x.apps ? ratingTag(x.rs / x.apps) : '–'}</td></tr>`).join('')}
  ${p.caps > tracked ? `<tr><td colspan="2" class="muted small">Jogos anteriores (sem detalhe por época)</td><td class="num">${p.caps - tracked}</td><td class="num">${Math.max(0, p.intGoals - rows.reduce((t, [, x]) => t + x.goals, 0))}</td><td class="num">–</td><td class="num">–</td></tr>` : ''}
  <tr class="me"><td colspan="2"><b>Total</b></td><td class="num"><b>${p.caps}</b></td><td class="num"><b>${p.intGoals}</b></td><td class="num"><b>${rows.reduce((t, [, x]) => t + x.assists, 0)}</b></td><td class="num">–</td></tr></tbody></table></div>`;
}

// Resumo dos troféus importantes (sem ter de contar na estante)
const isNatComp = (name) => /Seleç|Europeu|Mundial|Final Four|Nações|Euro\b|Copa América/.test(name);
export function trophyKind(t) {
  if (t.kind) return t.kind;
  // troféus antigos (sem tipo): deduz pelo nome
  if (EURO_DEFS.some((e) => e.name === t.name) || /Liga Elite|Taça da Europa|Troféu Continental|Libertadores|Campeões da América|Champions|Europa League|Conference/.test(t.name)) return 'continental';
  if (/Supertaça|Supercopa|Supercoppa|Supercup|Shield|Trophée/.test(t.name)) return 'super';
  if (isNatComp(t.name)) return 'national';
  if (/^Taça|Cup\b|Copa|Coppa|Pokal|Coupe|Beker|Puchar/.test(t.name)) return 'cup';
  return 'league';
}
function trophySummary(p) {
  const n = { continental: 0, league: 0, cup: 0, super: 0, national: 0 };
  for (const t of p.trophies) n[trophyKind(t)]++;
  const bolas = p.awards.filter((a) => a.name === "Bola d'Ouro").length;
  const mega = p.awards.filter((a) => a.name === "Mega Bola d'Ouro").length;
  const box = (icon, v, label) => `<div class="tsum ${v ? '' : 'zero'}"><span class="tsum-ic">${icon}</span><b>${v}</b><span>${label}</span></div>`;
  return `<div class="trophy-summary">
    ${box('⚽', bolas, `Bolas d'Ouro${mega ? ` <small>(+${mega} Mega)</small>` : ''}`)}
    ${box('⭐', n.continental, 'Continentais')}
    ${box('🥇', n.league, 'Ligas')}
    ${box('🏆', n.cup, 'Taças')}
    ${box('🛡️', n.super, 'Supertaças')}
    ${box('🌍', n.national, 'Pela seleção')}
  </div>`;
}

// ---------- Estante de troféus (8 por página, mais recentes primeiro) ----------
const AWARD_ICON = Object.fromEntries(Object.values(AWARDS).map((a) => [a.name, a.icon]));
function trophyIcon(t) {
  // foto real (patch de imagens), se houver
  const src = t.award ? imgFor('award', awardKeyOf(t.name)) : imgFor('trophy', t.compId);
  if (src) return `<img class="trophy-img" src="${h(src)}" alt="">`;
  if (t.award) return AWARD_ICON[t.name] || '🏅';
  return { continental: '⭐', super: '🛡️', national: '🌍', cup: '🏆', league: '🥇' }[trophyKind(t)];
}
export const SHELF_PER_PAGE = 8;
function shelfItems(p) {
  const list = [...p.trophies.map((t, i) => ({ ...t, i })), ...p.awards.map((t, i) => ({ ...t, award: true, i: i + 0.5 }))];
  return list.sort((a, b) => b.year - a.year || b.i - a.i);
}
export function trophyShelf(s) {
  const items = shelfItems(s.player);
  if (!items.length) return '<div id="trophy-shelf" class="shelf-empty muted small">A estante ainda está vazia. Ganha o teu primeiro troféu!</div>';
  const pages = Math.ceil(items.length / SHELF_PER_PAGE);
  const page = Math.min(Math.max(0, app.ui.shelfPage || 0), pages - 1);
  const view = items.slice(page * SHELF_PER_PAGE, (page + 1) * SHELF_PER_PAGE);
  while (view.length < SHELF_PER_PAGE) view.push(null);
  const cell = (t) => (t ? `<div class="shelf-item ${t.award ? 'award' : ''}" title="${h(t.name)} · ${seasonLabel(t.year)}${t.clubId && CLUBS[t.clubId] ? ` · ${h(CLUBS[t.clubId].name)}` : ''}">
      <span class="shelf-ic">${trophyIcon(t)}</span><span class="shelf-name">${h(t.name)}</span><span class="shelf-year">${seasonLabel(t.year)}</span></div>` : '<div class="shelf-item empty"></div>');
  return `<div id="trophy-shelf" class="shelf-wrap">
    <button class="shelf-arrow" data-action="shelf-page" data-dir="-1" ${page === 0 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
    <div class="shelf">
      <div class="shelf-row">${view.slice(0, 4).map(cell).join('')}</div>
      <div class="shelf-row">${view.slice(4).map(cell).join('')}</div>
      <div class="shelf-foot tiny muted">${items.length} troféu(s) e prémio(s) · página ${page + 1} de ${pages}</div>
    </div>
    <button class="shelf-arrow" data-action="shelf-page" data-dir="1" ${page >= pages - 1 ? 'disabled' : ''} aria-label="Página seguinte">›</button>
  </div>`;
}

// ---------- Prisão e sem clube ----------

function prisonTab(s) {
  const pr = s.player.prison;
  return `<div class="card hl center prison">
    <div style="font-size:3rem">🔒</div>
    <h2>Estás preso</h2>
    <p>Pena: <b>${pr.total} semana(s)</b> · ainda faltam <b>${pr.weeks}</b>.</p>
    <p class="small muted">Enquanto cumpres a pena, as competições continuam sem ti. O ${h(clubName(pr.clubId))} rescindiu o contrato e não te volta a contratar.</p>
    <button class="btn primary big" data-action="serve-prison">⏩ Cumprir a pena</button>
  </div>`;
}

function freeAgentTab(s) {
  return `<div class="card hl">
    <h2>🧳 Sem clube</h2>
    <p>Estás livre para assinar por um novo clube. Os clubes que te despediram não voltam a contratar-te.</p>
  </div>
  ${s.offers.length ? `<h2 style="margin-top:16px">Propostas (${s.offers.length})</h2><div class="grid g3">${s.offers.map((o) => offerCard(s, o)).join('')}</div>` : noOffersHtml()}`;
}

// Sem propostas e sem clube: nunca fica bloqueado, o agente arranja mais
function noOffersHtml() {
  return `<div class="card row between" style="margin-top:14px"><p class="muted">Recusaste todas as propostas e não tens clube.</p>
    <button class="btn primary" data-action="ask-offers">📞 Pedir ao agente novas propostas</button></div>`;
}

// ---------- Defeso ----------

const ordinal = (n) => `${n}.º`;

// Posição final do clube na época que acabou (ex.: "4.º na Liga Inglesa")
export function lastPosition(s, clubId) {
  const ls = s.world.lastSeason;
  if (!ls) return '';
  for (const [lid, rows] of Object.entries(ls.tables)) {
    const i = rows.findIndex((r) => r.id === clubId);
    if (i >= 0) return `${ordinal(i + 1)} na ${compInfo(lid).name} (${rows[i].pts} pts)`;
  }
  return '';
}

function seasonStatsHtml(s) {
  const ls = s.world.lastSeason;
  if (!ls || !Object.keys(ls.me).length) return '';
  const line = (r, key) => {
    if (!r) return '<span class="muted">—</span>';
    const top = r.top;
    if (r.rank === 1) return `<b class="green">1.º</b> <span class="tiny muted">(líder)</span>`;
    return `<b>${ordinal(r.rank)}</b> <span class="tiny muted">· líder: ${h(top.name)} (${h(clubName(top.teamId))}) com ${key === 'avg' ? Number(top.v).toFixed(2) : top.v}</span>`;
  };
  const rows = Object.entries(ls.me).sort((a, b) => b[1].apps - a[1].apps);
  return `<div class="card" style="margin-top:14px;overflow:auto"><h3>📊 A tua época ${seasonLabel(ls.year)} por competição</h3>
    <table><thead><tr><th>Competição</th><th class="num">Jogos</th><th class="num">Golos</th><th>Ranking golos</th><th class="num">Assist.</th><th>Ranking assist.</th><th class="num">Média</th><th>Ranking média</th></tr></thead>
    <tbody>${rows.map(([cid, m]) => `<tr><td>${compInfo(cid).icon} ${h(compInfo(cid).name)}${ls.champions[cid] ? ` <span class="tiny muted">· 🏆 ${h(clubName(ls.champions[cid]))}</span>` : ''}</td>
      <td class="num">${m.apps}</td><td class="num"><b>${m.g}</b></td><td>${m.g ? line(m.goals, 'g') : '<span class="muted">—</span>'}</td>
      <td class="num"><b>${m.a}</b></td><td>${m.a ? line(m.assists, 'a') : '<span class="muted">—</span>'}</td>
      <td class="num">${ratingTag(m.avg)}</td><td>${m.average ? line(m.average, 'avg') : '<span class="tiny muted">poucos jogos</span>'}</td></tr>`).join('')}</tbody></table>
    <p class="tiny muted">As tabelas finais de todas as ligas estão no separador Competições.</p>
  </div>`;
}

function offseasonTab(s) {
  const p = s.player;
  const r = s.seasonReport;
  const lastH = [...p.history].reverse().find((x) => x.year === s.world.year - 1);
  const can = canStartSeason(s);
  const sf = summerUserFixture(s);
  const sc = summerComp(s.world);
  const summerHtml = sf ? `<div class="banner"><span>🏳️ <b>${h(sc.name)}</b> — próximo jogo: ${h(sf.roundName)} vs ${badge(sf.h === sf.teamId ? sf.a : sf.h, 16)} ${h(clubName(sf.h === sf.teamId ? sf.a : sf.h))}</span><button class="btn primary" data-action="summer-play">⚽ Jogar</button></div>`
    : sc && sc.clubWorldCup && sc.teams.includes(p.contract?.clubId) ? `<div class="banner y"><span>🌐 O teu clube já terminou a participação no ${h(sc.name)}. O torneio acaba quando começares a nova época.</span></div>`
    : sc && !sc.clubWorldCup && s.summerCalled ? `<div class="banner y"><span>🏳️ A tua seleção já terminou a participação no ${h(sc.name)}. O torneio acaba quando começares a nova época.</span></div>` : '';
  return `${summerHtml}<div class="card hl">
    <h2>☀️ Fim da época ${seasonLabel(s.world.year - 1)}</h2>
    ${r ? `<p>${badge(r.clubId, 20)} ${h(clubName(r.clubId))} terminou em <b>${r.position}.º lugar</b> na ${h(leagueById(r.leagueId).name)}.</p>
      ${r.trophies.map((t) => `<span class="trophy">🏆 ${h(t)}</span>`).join('')}${r.awards.map((t) => `<span class="trophy">🏅 ${h(t)}</span>`).join('')}
      ${r.notes.map((n) => `<p class="small muted">• ${h(n)}</p>`).join('')}` : ''}
    ${lastH ? `<div class="kv" style="max-width:420px;margin-top:8px"><span>Jogos</span><b>${lastH.apps}</b><span>Golos / Assist.</span><b>${lastH.goals} / ${lastH.assists}</b><span>Nota média</span><span>${lastH.avgRating ? ratingTag(lastH.avgRating) : '–'}</span></div>` : ''}
    <p style="margin-top:10px">Tens agora <b>${p.age} anos</b> e overall <b>${ovr(p)}</b>. O mercado de verão está aberto.</p>
  </div>
  ${seasonStatsHtml(s)}
  ${s.offers.length ? `<h2 style="margin-top:16px">Propostas (${s.offers.length})</h2><div class="grid g3">${s.offers.map((o) => offerCard(s, o)).join('')}</div>` : can ? '<p class="muted" style="margin-top:14px">Sem propostas neste verão.</p>' : noOffersHtml()}
  <div class="card row between" style="margin-top:16px">
    <div>${can ? `<p>Se não aceitares nenhuma proposta, continuas no ${h(clubName(p.contract.clubId))} (contrato até ${seasonLabel(p.contract.endYear)}).</p>` : '<p class="red">O teu contrato terminou. Tens de assinar por um clube para começar a época.</p>'}
      <p class="tiny muted">Podes também mudar de agente no separador Contrato & Agente antes de decidir.</p></div>
    <div class="row">
      ${p.age >= 33 ? '<button class="btn danger" data-action="retire-ask1">Terminar carreira</button>' : ''}
      <button class="btn primary big" data-action="start-season" ${can ? '' : 'disabled'}>Começar época ${seasonLabel(s.world.year)} →</button>
    </div>
  </div>`;
}

// Resumo final da carreira: números, títulos, conquistas, momentos, vítima favorita, controvérsias e veredicto
const LEGACY_TIERS = [
  [210, '🐐', 'Um dos maiores de sempre', 'O teu nome vai ser falado durante gerações. Poucos chegaram tão alto.'],
  [160, '👑', 'Lenda do futebol', 'Uma carreira gigante, cheia de títulos e noites inesquecíveis.'],
  [120, '🌟', 'Estrela mundial', 'Foste um dos melhores da tua geração.'],
  [90, '⭐', 'Grande jogador', 'Uma carreira de alto nível, respeitada em todo o lado.'],
  [65, '👍', 'Jogador sólido', 'Uma carreira honesta e profissional.'],
  [0, '🌱', 'Carreira modesta', 'Nem todos chegam ao topo — mas viveste o sonho de ser futebolista.'],
];
export function renderRetired(s) {
  const p = s.player;
  const hist = p.history || [];
  const apps = sum(hist.map((x) => x.apps)), goals = sum(hist.map((x) => x.goals)), assists = sum(hist.map((x) => x.assists));
  const rated = hist.filter((x) => x.avgRating && x.apps);
  const avgR = rated.length ? sum(rated.map((x) => x.avgRating * x.apps)) / sum(rated.map((x) => x.apps)) : null;
  const best = Math.max(...hist.map((x) => x.ovr || 0), ovr(p));
  const bolas = p.awards.filter((a) => a.name === "Bola d'Ouro").length;
  const legacy = Math.round(best * 0.6 + p.trophies.length * 3 + p.awards.length * 4 + bolas * 15 + p.caps * 0.15 + goals * 0.05 + (avgR ? (avgR - 6.5) * 20 : 0));
  const tier = LEGACY_TIERS.find(([min]) => legacy >= min);
  const stars = Math.max(1, 6 - LEGACY_TIERS.indexOf(tier));
  const first = hist[0]?.year ?? p.retiredYear;
  const clubs = [...new Set(hist.map((x) => x.clubId))];
  // vítima favorita
  const fav = Object.entries(p.goalsVs || {}).sort((a, b) => b[1] - a[1])[0];
  // controvérsias
  const t = p.traits || {};
  const contro = [
    t.fixing ? '🕶️ Envolvido em manipulação de resultados' : '',
    t.doping ? `💉 Usou doping${t.dopingBan ? ' — e foi suspenso' : ''}` : '',
    t.prison ? '🔒 Esteve preso' : '',
    t.reds >= 3 ? `🟥 ${t.reds} expulsões` : '',
    t.clashes >= 3 ? `💥 ${t.clashes} polémicas com treinadores, colegas ou imprensa` : '',
    t.parties >= 4 ? `🥳 Conhecido pelas festas (${t.parties})` : '',
  ].filter(Boolean);
  const moments = [...(p.milestones || [])];
  for (const a of p.awards) moments.push({ year: a.year, text: `${a.name === "Bola d'Ouro" ? '🏆 ' : ''}${a.name}` });
  const firstTrophy = [...p.trophies].sort((a, b) => a.year - b.year)[0];
  if (firstTrophy) moments.push({ year: firstTrophy.year, text: `Primeiro troféu: ${firstTrophy.name}` });
  moments.sort((a, b) => a.year - b.year);
  const styles = playStyles(p, { charisma: style(p) });
  return `<div class="retire-page"><div class="card retire-card">
    <div class="retire-head">
      <div class="avatar-stage">${avatarSvg(p.avatar, { size: 150 })}</div>
      <div class="col" style="gap:4px">
        <span class="celebration-kicker" style="margin:0">Fim de carreira</span>
        <h1 style="margin:0">${h(p.name)}</h1>
        <span class="muted">${POSITIONS[p.position].name} · ${seasonLabel(first)} a ${seasonLabel(hist.length ? Math.max(...hist.map((x) => x.year)) : first)} · retirou-se aos ${p.age} anos · ${clubs.length} clube(s)</span>
        <div class="legacy"><span class="legacy-ic">${tier[1]}</span><div><b>${tier[2]}</b><div class="tiny">${tier[3]}</div></div><span class="legacy-stars">${'★'.repeat(stars)}${'☆'.repeat(6 - stars)}</span></div>
      </div>
    </div>
    <div class="grid g4" style="margin-top:12px">
      <div class="stat-box"><b>${apps}</b><span>Jogos</span></div>
      <div class="stat-box"><b>${goals}</b><span>Golos</span></div>
      <div class="stat-box"><b>${assists}</b><span>Assistências</span></div>
      <div class="stat-box"><b>${avgR ? avgR.toFixed(2) : '–'}</b><span>Média de carreira</span></div>
      <div class="stat-box"><b>${p.caps}</b><span>Internacionalizações (${p.intGoals} golos)</span></div>
      <div class="stat-box"><b>${best}</b><span>Melhor overall</span></div>
      <div class="stat-box"><b>${money(p.careerEarnings)}</b><span>Ganhos na carreira</span></div>
      <div class="stat-box"><b>${legacy}</b><span>Pontuação de legado</span></div>
    </div>
    ${trophySummary(p)}
    <div class="grid g2" style="margin-top:12px">
      <div class="card"><h3>🏆 Títulos</h3>${p.trophies.length ? [...p.trophies].sort((a, b) => a.year - b.year).map((x) => `<div class="small">${seasonLabel(x.year)} · <b>${h(x.name)}</b>${x.clubId && getTeam(x.clubId) ? ` <span class="muted">(${h(getTeam(x.clubId).name)})</span>` : ''}</div>`).join('') : '<p class="muted small">Nenhum título.</p>'}</div>
      <div class="card"><h3>⭐ Momentos importantes</h3>${moments.length ? moments.slice(0, 30).map((m) => `<div class="small">${seasonLabel(m.year)} · ${h(m.text)}</div>`).join('') : '<p class="muted small">Sem registos.</p>'}</div>
      <div class="card"><h3>🎯 Vítima favorita</h3>${fav ? `<p>${badge(fav[0], 22)} <b>${h(getTeam(fav[0])?.name || fav[0])}</b> — marcaste-lhes <b>${fav[1]} golo(s)</b>.</p>` : '<p class="muted small">Sem dados.</p>'}
        <h3 style="margin-top:10px">🎭 Estilo de jogador</h3>${styles.length ? styles.map((x) => `<span class="pill tiny" style="margin:2px">${x.icon} ${h(x.name)}</span>`).join('') : '<p class="muted small">Por definir.</p>'}</div>
      <div class="card"><h3>⚠️ Controvérsias</h3>${contro.length ? contro.map((c) => `<div class="small">${c}</div>`).join('') : '<p class="small green">Carreira limpa: nenhuma controvérsia.</p>'}</div>
    </div>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary big" data-action="new-career">Nova carreira</button></div>
  </div></div>`;
}

// ---------- Decisões (modal) ----------

// Entrevista: repórter com microfone do canal/rádio/jornal, e a pergunta
function interviewHtml(msg) {
  const d = msg.data;
  const media = mediaById(d.media);
  const kind = MEDIA_KIND[media.kind] || MEDIA_KIND.tv;
  const initials = media.name.replace(/[^A-Za-zÀ-ÿ0-9 ]/g, '').split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase();
  const mic = `<svg class="iv-mic" viewBox="0 0 60 90" width="54" height="81" aria-hidden="true">
    <rect x="25" y="40" width="10" height="46" rx="4" fill="#2b2b2b"/>
    <rect x="12" y="34" width="36" height="22" rx="4" fill="${media.color}" stroke="rgba(0,0,0,.35)"/>
    <text x="30" y="49.5" text-anchor="middle" font-size="10" font-weight="900" font-family="system-ui,sans-serif" fill="#fff">${h(initials)}</text>
    <circle cx="30" cy="20" r="17" fill="#3a3a3a"/><circle cx="30" cy="20" r="17" fill="url(#micgrid)"/>
    <defs><pattern id="micgrid" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#777"/></pattern></defs>
  </svg>`;
  return `<div class="iv-head">
      <div class="iv-reporter">${avatarSvg(d.reporter?.avatar || {}, { size: 112, shirt: media.color, shirt2: '#ffffff' })}${mic}</div>
      <div class="col" style="gap:4px;min-width:0">
        <span class="iv-channel" style="--ch:${media.color}">${kind.icon} ${h(media.name)}</span>
        <span class="tiny muted">${h(d.reporter?.name || 'Repórter')} · ${kind.label}</span>
        <h2 style="margin:4px 0 0">${h(msg.title)}</h2>
      </div>
    </div>
    <blockquote class="iv-q">“${h(msg.body)}”</blockquote>
    <div class="opts">${d.options.map((o) => `<button class="btn" data-action="decide" data-id="${msg.id}" data-opt="${o.id}">🗣️ ${h(o.label)}</button>`).join('')}</div>`;
}

export function showDecision(msg) {
  if (msg.kind === 'court') {
    const cq = courtQuestion(msg);
    openModal(`<h2>⚖️ Tribunal · pergunta ${cq.n} de ${cq.total}</h2>
      <p class="small muted">Precisas de pelo menos ${COURT_TO_WIN} respostas convincentes para seres ilibado.</p>
      <p class="court-q">"${h(cq.q)}"</p>
      <div class="opts">${cq.options.map((o) => `<button class="btn" data-action="court-answer" data-id="${msg.id}" data-opt="${o.id}">${h(o.label)}</button>`).join('')}</div>`);
    return;
  }
  if (msg.kind === 'event' && msg.data?.ev === 'interview' && msg.data.media) { openModal(interviewHtml(msg), 'interview-modal'); return; }
  let opts;
  if (msg.kind === 'coach') opts = COACH_OPTIONS[msg.data.kind];
  else opts = eventOptions(msg);
  openModal(`<h2>${h(msg.title)}</h2><p>${h(msg.body)}</p>
    <div class="opts">${opts.map((o) => `<button class="btn" data-action="decide" data-id="${msg.id}" data-opt="${o.id}">${h(o.label)}</button>`).join('')}</div>`);
}

export function checkBlocking() {
  const s = app.state;
  if (!s || s.phase !== 'week' && s.phase !== 'offseason') return;
  // primeiro as celebrações (troféus, gala); as decisões aparecem depois
  if ((s.celebrations || []).length || document.querySelector('.celebration')) return;
  const m = blockingMessage(s);
  if (m && !document.querySelector('.modal')) showDecision(m);
}

// ---------- Ações ----------

register({
  tab: (d) => { app.tab = d.tab; app.render(); window.scrollTo(0, 0); },
  league: (d) => { app.ui.league = d.l; app.render(); },
  'plan-type': (d, el) => { const s = app.state; s.plan[+d.i].type = el.value; app.save(); app.render(); },
  'plan-int': (d, el) => { const s = app.state; s.plan[+d.i].intensity = el.value; app.save(); app.render(); },
  'preset-load': (d) => {
    const s = app.state;
    const pr = s.planPresets?.[+d.i];
    if (!pr) return;
    s.plan = pr.plan.map((x) => ({ ...x }));
    app.save(); app.render(); toast(`Preset "${pr.name}" aplicado.`);
  },
  'preset-save-ask': (d) => {
    const s = app.state;
    const cur = s.planPresets?.[+d.i];
    openModal(`<h2>💾 Guardar preset ${+d.i + 1}</h2>
      <p class="small muted">Guarda o plano de treino atual (os 5 dias e as intensidades) para o aplicares com um clique.${cur ? ` Vai substituir "${h(cur.name)}".` : ''}</p>
      <label class="col" style="gap:4px;margin:10px 0"><span class="small">Nome</span><input id="preset-name" maxlength="18" value="${h(cur?.name || ['Finalização', 'Geral', 'Recuperação'][+d.i])}"></label>
      <div class="row"><button class="btn primary" data-action="preset-save" data-i="${d.i}">Guardar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
    setTimeout(() => document.getElementById('preset-name')?.select(), 50);
  },
  'preset-save': (d) => {
    const s = app.state;
    const name = (document.getElementById('preset-name')?.value || '').trim() || `Preset ${+d.i + 1}`;
    if (!s.planPresets) s.planPresets = [null, null, null];
    s.planPresets[+d.i] = { name: name.slice(0, 18), plan: s.plan.map((x) => ({ ...x })) };
    closeModal(); app.save(); app.render(); toast(`Preset "${name}" guardado.`);
  },
  'preset-del': (d) => {
    const s = app.state;
    if (!s.planPresets?.[+d.i]) return;
    s.planPresets[+d.i] = null;
    app.save(); app.render();
  },
  preset: (d) => {
    const s = app.state;
    const k = keyTrainings(s.player);
    s.plan = PRESETS[d.p](k).map(([type, intensity]) => ({ type, intensity }));
    app.save(); app.render();
  },
  'play-week': () => {
    const s = app.state;
    const m = blockingMessage(s);
    if (m) { showDecision(m); return; }
    s.lastWeek = effectivePlan(s.plan).plan.map((d, i) => ({ day: WEEK_DAYS[i], ...trainDay(s.player, d) }));
    s.weekQueue = prepareWeekQueue(s);
    const ft = firstTeamFixture(s);
    s.match = ft ? createMatch(s, ft) : createMatch(s);
    s.phase = 'prematch';
    app.save(); app.render(); window.scrollTo(0, 0);
  },
  'offer-accept': (d) => {
    const s = app.state;
    const o = s.offers.find((x) => x.id === d.id);
    if (!o) return;
    openModal(`<h2>Assinar pelo ${h(clubName(o.clubId))}?</h2><p>${ROLES[o.role].name} · ${money(o.wage)}/sem. · ${o.years} época(s). As outras propostas serão recusadas.</p>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-action="offer-confirm" data-id="${o.id}">Assinar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'offer-confirm': (d) => {
    const s = app.state;
    const o = s.offers.find((x) => x.id === d.id);
    closeModal();
    if (!o) return;
    acceptOffer(s, o);
    if (s.window === 'inverno') s.window = null;
    if (s.phase === 'freeagent') s.phase = 'week';
    app.save(); app.render(); toast(`Assinaste pelo ${clubName(o.clubId)}!`);
  },
  'offer-negotiate': (d) => {
    const s = app.state;
    const o = s.offers.find((x) => x.id === d.id);
    if (!o) return;
    const r = negotiate(s, o);
    if (r.result === 'withdrawn') s.offers = s.offers.filter((x) => x.id !== o.id);
    app.save(); app.render(); toast(r.text, 3500);
  },
  'offer-reject': (d) => {
    const s = app.state;
    s.offers = s.offers.filter((x) => x.id !== d.id);
    app.save(); app.render();
    if (!s.offers.length && (s.phase === 'freeagent' || (s.phase === 'offseason' && !canStartSeason(s)))) toast('Sem propostas: pede ao agente para procurar novos clubes.');
  },
  'ask-offers': () => { const n = askAgentForOffers(app.state); app.save(); app.render(); toast(n ? `${n} nova(s) proposta(s).` : 'Ainda sem propostas.'); },
  'transfer-request': () => {
    openModal(`<h2>Pedir transferência?</h2><p>A relação com o treinador e com os adeptos vai piorar, mas na próxima janela vais ter mais propostas.</p>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-action="transfer-confirm">Pedir</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'transfer-confirm': () => { closeModal(); requestTransfer(app.state); app.save(); app.render(); toast('Pedido de transferência entregue.'); },
  'agent-fire': () => {
    openModal(`<h2>Dispensar o agente?</h2><p>Deixas de pagar comissão, mas ficas sem ninguém a trabalhar o mercado por ti. Para ter outro agente, terá de ser ele a vir ter contigo.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="agent-fire-confirm">Dispensar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'agent-fire-confirm': () => { closeModal(); fireAgent(app.state); app.save(); app.render(); toast('Agente dispensado.'); },
  'sponsor-accept': (d) => {
    const s = app.state;
    const m = s.inbox.find((x) => x.id === d.id);
    if (!m) return;
    const err = acceptSponsor(s, m, d.plan);
    if (err) { toast(err, 4000); return; }
    app.save(); app.render(); toast('Patrocínio assinado!');
  },
  'msg-reject': (d) => { const m = app.state.inbox.find((x) => x.id === d.id); if (m) rejectMessage(m); app.save(); app.render(); },
  career: () => openModal(careerModalHtml(app.state), 'wide'),
  'shelf-page': (d) => {
    app.ui.shelfPage = (app.ui.shelfPage || 0) + Number(d.dir);
    const el = document.getElementById('trophy-shelf');
    if (el) el.outerHTML = trophyShelf(app.state);
  },
  'open-decision': (d) => { const m = app.state.inbox.find((x) => x.id === d.id); if (m) showDecision(m); },
  decide: (d) => {
    const s = app.state;
    const m = s.inbox.find((x) => x.id === d.id);
    if (!m) return;
    const txt = m.kind === 'coach' ? resolveCoach(s, m, d.opt) : resolveEvent(s, m, d.opt);
    m.read = true;
    closeModal();
    app.save(); app.render();
    toast(txt, 3800);
  },
  'close-modal': () => closeModal(),
  'court-answer': (d) => {
    const s = app.state;
    const m = s.inbox.find((x) => x.id === d.id);
    if (!m) return;
    const r = answerCourt(s, m, d.opt);
    if (!r.done) { showDecision(m); app.save(); return; }
    m.read = true;
    closeModal();
    app.tab = 'semana';
    app.save(); app.render();
    openModal(`<h2>${r.verdict === 'ilibado' ? '✅ Ilibado' : '🔒 Condenado'}</h2><p>${richText(r.text)}</p><div class="row" style="margin-top:12px"><button class="btn primary" data-action="close-modal">Continuar</button></div>`);
  },
  'serve-prison': () => {
    const s = app.state;
    servePrison(s);
    app.tab = 'semana';
    app.save(); app.render(); window.scrollTo(0, 0);
    toast(s.phase === 'offseason' ? 'Saíste em liberdade no fim da época.' : 'Estás em liberdade. Escolhe um novo clube.');
  },
  'summer-play': () => {
    const s = app.state;
    const f = summerUserFixture(s);
    if (!f) return;
    s.match = createMatch(s, f);
    s.phase = 'prematch';
    app.save(); app.render(); window.scrollTo(0, 0);
  },
  'start-season': () => { const s = app.state; if (!canStartSeason(s)) return; startNewSeason(s); app.save(); app.render(); window.scrollTo(0, 0); },
  'retire-ask1': () => {
    openModal(`<h2>🏁 Terminar a carreira?</h2><p><b>Tem a certeza?</b> Vais pendurar as chuteiras e ver o resumo da tua carreira.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="retire-ask2">Sim, tenho a certeza</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'retire-ask2': () => {
    openModal(`<h2>⚠️ Última confirmação</h2><p><b>Tem mesmo a certeza?</b> Esta decisão é definitiva: a carreira termina aqui e não há volta atrás.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="retire-confirm">Retirar-me definitivamente</button><button class="btn" data-action="close-modal">Afinal não</button></div>`);
  },
  retire: () => {
    openModal(`<h2>Terminar a carreira?</h2><p>Esta decisão é final para este jogador.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="retire-confirm">Retirar-me</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'retire-confirm': () => { closeModal(); retire(app.state); app.save(); app.render(); },
  'new-career': () => { app.state = null; clearSave(); initCreator(); app.render(); },
  settings: () => {
    const pr = loadPrefs();
    openModal(`<h2>Opções</h2>
      <h3>Aspeto</h3>
      <div class="theme-opts">
        <button class="btn ${pr.mode === 'dark' ? 'sel' : ''}" data-action="theme-mode" data-mode="dark">🌙 Modo escuro</button>
        <button class="btn ${pr.mode === 'light' ? 'sel' : ''}" data-action="theme-mode" data-mode="light">☀️ Modo claro</button>
      </div>
      <label class="row" style="margin-top:10px;cursor:pointer"><input type="checkbox" data-change="theme-team" ${pr.teamColor ? 'checked' : ''}> <span class="small">Detalhes com as cores do meu clube</span></label>
      <label class="row" style="margin-top:6px;cursor:pointer"><input type="checkbox" data-change="sound-toggle" ${pr.sound !== false ? 'checked' : ''}> <span class="small">🔊 Sons (golos, apito e troféus)</span></label>
      <label class="row volume-row" style="margin-top:6px"><span class="small">Volume</span><input type="range" min="0" max="100" step="5" value="${pr.volume ?? 70}" data-input="sound-volume" data-change="sound-volume-test" aria-label="Volume dos efeitos sonoros" ${pr.sound === false ? 'disabled' : ''}><b class="small" id="vol-val">${pr.volume ?? 70}%</b></label>
      <p class="tiny muted">As cores do clube só aparecem nos detalhes (botões, bordas, barras e destaques). Os fundos ficam neutros.</p>
      <h3 style="margin-top:14px">Tamanho do HUD</h3>
      <div class="theme-opts">${Object.entries(HUD_SIZES).map(([k, v]) => `<button class="btn ${(pr.hud || 2) === Number(k) ? 'sel' : ''}" data-action="hud-size" data-size="${k}">${k} · ${v.label}</button>`).join('')}</div>
      <p class="tiny muted">Escolhe conforme o teu ecrã: 3 para 1440p, 2 para 1080p (normal) e 1 para 720p.</p>
      <h3 style="margin-top:14px">Nomes</h3>
      <p class="tiny muted">Muda os nomes dos clubes, ligas e competições com um ficheiro JSON (por exemplo <b>nomes/nomes-reais.json</b>, que vem com o jogo). ${loadCustomNames() ? '<span class="green">Estás a usar nomes personalizados.</span>' : 'Estás a usar os nomes originais do jogo.'}</p>
      <div class="opts">
        <label class="btn">🏷️ Carregar nomes personalizados<input type="file" accept="application/json,.json" data-change="names-import" hidden></label>
        <button class="btn" data-action="names-template">📄 Descarregar modelo</button>
        ${loadCustomNames() ? '<button class="btn danger" data-action="names-reset">↩️ Repor nomes originais</button>' : ''}
      </div>
      <h3 style="margin-top:14px">Imagens (logótipos, troféus e prémios)</h3>
      <p class="tiny muted">O jogo não traz imagens reais. Podes carregar as tuas: uma pasta com <b>clubes/</b>, <b>trofeus/</b> e <b>premios/</b>, com o id como nome do ficheiro (ex.: <b>clubes/benfica.png</b>, <b>trofeus/eu1.png</b>, <b>premios/bola.png</b>). Vê <b>imagens/LEIA-ME.txt</b> e a lista de ids. ${(() => { const n = imageCounts(); return n.club + n.trophy + n.award ? `<span class="green">Carregados: ${n.club} logótipos, ${n.trophy} troféus, ${n.award} prémios.</span>` : 'Sem imagens carregadas.'; })()}</p>
      <div class="opts">
        <label class="btn">📁 Carregar pasta de imagens<input type="file" webkitdirectory directory multiple data-change="img-import" hidden></label>
        <label class="btn">🖼️ Carregar ficheiros<input type="file" multiple accept="image/*,.json,application/json" data-change="img-import" hidden></label>
        <button class="btn" data-action="img-template">📄 Lista de ids</button>
        ${(() => { const n = imageCounts(); return n.club + n.trophy + n.award ? '<button class="btn danger" data-action="img-reset">↩️ Apagar imagens</button>' : ''; })()}
      </div>
      <h3 style="margin-top:14px">Gravação</h3>
      <div class="opts">
      <button class="btn" data-action="export">💾 Exportar gravação (ficheiro)</button>
      <label class="btn">📂 Importar gravação<input type="file" accept="application/json" data-change="import" hidden></label>
      <button class="btn danger" data-action="reset-ask">🗑️ Começar nova carreira</button>
      <button class="btn" data-action="close-modal">Fechar</button></div>
      <p class="tiny muted" style="margin-top:10px">O jogo grava automaticamente no browser depois de cada ação.</p>`);
  },
  'hud-size': (d) => { savePrefs({ ...loadPrefs(), hud: Number(d.size) }); applyHud(); app.render(); runAction('settings', document.body); },
  'theme-mode': (d) => { savePrefs({ ...loadPrefs(), mode: d.mode }); app.render(); runAction('settings', document.body); },
  'theme-team': (d, el) => { savePrefs({ ...loadPrefs(), teamColor: el.checked }); app.render(); },
  'sound-toggle': (d, el) => { savePrefs({ ...loadPrefs(), sound: el.checked }); const r = document.querySelector('[data-input="sound-volume"]'); if (r) r.disabled = !el.checked; },
  'sound-volume': (d, el) => { savePrefs({ ...loadPrefs(), volume: Number(el.value) }); const v = document.getElementById('vol-val'); if (v) v.textContent = `${el.value}%`; },
  'sound-volume-test': () => previewVolume(),
  export: () => exportSave(app.state),
  'names-import': async (d, el) => {
    const f = el.files[0];
    if (!f) return;
    const res = parseNamesFile(await f.text());
    if (res.error) { toast(res.error); return; }
    saveCustomNames(res.names);
    sessionStorage.setItem('goalforge-names-msg', `Nomes carregados: ${res.counts.clubes} clubes, ${res.counts.ligas} ligas, ${res.counts.competicoes} competições, ${res.counts.media || 0} órgãos de comunicação.`);
    location.reload(); // recarrega para aplicar os nomes em todo o lado
  },
  'names-reset': () => {
    clearCustomNames();
    sessionStorage.setItem('goalforge-names-msg', 'Nomes originais repostos.');
    location.reload();
  },
  'look-open': () => openModal(lookModalHtml(app.state.player)),
  'look-cycle': (d) => {
    const p = app.state.player;
    if (LOOK_LOCKED.includes(d.key)) return;
    const vals = AVATAR_OPTIONS[d.key].values;
    const i = vals.indexOf(p.avatar[d.key]);
    p.avatar[d.key] = vals[(i + Number(d.dir) + vals.length) % vals.length];
    app.save(); app.render();
    openModal(lookModalHtml(p));
  },
  'img-import': async (d, el) => {
    const files = [...(el.files || [])];
    if (!files.length) return;
    toast('A carregar imagens...');
    try {
      const r = await importImageFiles(files);
      if (!r.total) { toast(`Nenhuma imagem reconhecida${r.skipped ? ` (${r.skipped} ficheiros ignorados — verifica os nomes/ids)` : ''}.`, 4500); return; }
      sessionStorage.setItem('goalforge-names-msg', `Imagens carregadas: ${r.club} logótipos, ${r.trophy} troféus, ${r.award} prémios${r.skipped ? ` (${r.skipped} ignorados)` : ''}.`);
      location.reload();
    } catch { toast('Não foi possível guardar as imagens neste browser.'); }
  },
  'img-reset': async () => {
    await clearImages();
    sessionStorage.setItem('goalforge-names-msg', 'Imagens apagadas.');
    location.reload();
  },
  'img-template': () => {
    const blob = new Blob([JSON.stringify(imagesTemplate(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'goalforge-imagens-ids.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  'names-template': () => {
    const blob = new Blob([JSON.stringify(namesTemplate(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'goalforge-nomes-modelo.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import: async (d, el) => {
    const f = el.files[0];
    if (!f) return;
    try { app.state = await importSave(f); applyCustomNames(app.state.world); ensurePlayer(app.state.player); ensureShop(app.state); ensureSquads(app.state.world); ensureComps(app.state.world, simulateCompsWeek); app.save(); closeModal(); app.render(); toast('Gravação importada.'); }
    catch { toast('Ficheiro inválido.'); }
  },
  'reset-ask': () => {
    openModal(`<h2>Apagar esta carreira?</h2><p>A carreira atual será apagada do browser. Exporta-a primeiro se a quiseres guardar.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="new-career-confirm">Apagar e recomeçar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'new-career-confirm': () => { closeModal(); app.state = null; clearSave(); initCreator(); app.render(); },
});
