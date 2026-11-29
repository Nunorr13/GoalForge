// Ecrãs principais da carreira
import { app, register, runAction, h, badge, clubName, ratingTag, bar, energyCls, toast, openModal, closeModal } from './app.js';
import { avatarSvg } from '../avatar.js';
import { ATTRS, ATTR_KEYS, POSITIONS, TRAININGS, INTENSITIES, WEEK_DAYS, ROLES, AGENTS, BRANDS, BRAND_CATS, NATIONS } from '../data/content.js';
import { CLUBS, LEAGUES, leagueById } from '../data/leagues.js';
import { ovr, overall, effects, style, weeklyUpkeep, potentialLabel, trainDay, effectivePlan } from '../player.js';
import { standings, findFixture, seasonLabel } from '../season.js';
import { createMatch, startChance, form } from '../match.js';
import {
  agentOf, seasonRounds, playerLeague, marketValue, repLabel, reachInfo, negotiate, acceptOffer,
  blockingMessage, COACH_OPTIONS, resolveCoach, eventOptions, resolveEvent, acceptSponsor, rejectMessage,
  fireAgent, requestTransfer, MAX_SPONSORS, canStartSeason, startNewSeason, retire, sponsorAnnualValue,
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
import { leagueLeaders, ensureSquads } from '../squads.js';
import { loadPrefs, savePrefs } from './theme.js';

const TABS = [
  ['semana', '📅 Semana'], ['jogador', '🧍 Jogador'], ['liga', '🏆 Liga'], ['contrato', '📝 Contrato'],
  ['patrocinios', '💼 Patrocínios'], ['bens', '🏠 Bens'], ['noticias', '📰 Notícias'], ['mensagens', '✉️ Mensagens'], ['ajuda', '❓ Ajuda'],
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
        <span class="tiny muted ellipsis">${lg.flag} ${h(lg.name)}</span></div>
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
    case 'liga': body = leagueTab(s); break;
    case 'contrato': body = contractTab(s); break;
    case 'patrocinios': body = sponsorsTab(s); break;
    case 'bens': body = shopTab(s); break;
    case 'noticias': body = newsTab(s); break;
    case 'mensagens': body = inboxTab(s); break;
    case 'ajuda': body = helpTab(s); break;
    default: body = s.phase === 'offseason' ? offseasonTab(s) : weekTab(s);
  }
  return `<div class="shell layout">${sidebar(s)}<main class="main-col">${tabsNav(s)}${body}</main></div>`;
}

// ---------- Semana ----------

function projectEnergy(p, plan) {
  const fx = effects(p);
  let e = p.energy;
  return plan.map((d) => {
    const t = TRAININGS[d.type];
    const before = e;
    if (p.injury) e += (t.rest ? t.energy : 8) + 5 + fx.recovery;
    else if (t.rest) e += t.energy + 5 + fx.recovery;
    else e += INTENSITIES[d.intensity].energy + 5 + fx.recovery;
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
  if (p.suspended) banners.push(`<div class="banner y"><span>🟥 Estás castigado no próximo jogo.</span></div>`);
  if (p.trialGames > 0) banners.push(`<div class="banner"><span>⭐ O treinador prometeu-te a titularidade nos próximos ${p.trialGames} jogo(s).</span></div>`);
  if (p.money < 0) banners.push(`<div class="banner y"><span>💸 Estás com saldo negativo. Vende bens ou corta despesas com staff.</span><button class="btn sm" data-action="tab" data-tab="bens">Bens</button></div>`);
  const unresolved = s.inbox.filter((m) => !m.resolved && m.kind === 'sponsor').length;
  if (unresolved) banners.push(`<div class="banner"><span>💼 Tens ${unresolved} proposta(s) de patrocínio por responder.</span><button class="btn sm" data-action="tab" data-tab="patrocinios">Ver</button></div>`);

  let nextMatch = '<p class="muted">Sem jogo esta semana.</p>';
  if (fx) {
    const tr = s.world.clubRating[p.contract.clubId], or = s.world.clubRating[fx.opp];
    const diff = or - tr;
    const nM = 2 + (diff >= 3 ? 1 : 0) + (diff >= 8 ? 1 : 0);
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
    <div class="card"><h3>Próximo jogo · Jornada ${s.world.week + 1}</h3>${nextMatch}</div>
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
      <div class="row">
        <span class="tiny muted">Predefinições:</span>
        <button class="btn sm" data-action="preset" data-p="equilibrado">Equilibrado</button>
        <button class="btn sm" data-action="preset" data-p="intenso">Intenso</button>
        <button class="btn sm" data-action="preset" data-p="leve">Poupar</button>
      </div>
    </div>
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

function playerTab(s) {
  const p = s.player;
  const club = CLUBS[p.contract.clubId];
  const w = POSITIONS[p.position].weights;
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  const nation = NATIONS.find((n) => n.id === p.nation);
  return `<div class="grid g2">
    <div class="card row" style="align-items:flex-start;gap:18px">
      <div class="avatar-stage">${avatarSvg(p.avatar, { size: 170, shirt: club.c1, shirt2: club.c2 })}</div>
      <div class="col grow">
        <h2>${h(p.name)}</h2>
        <div class="row"><span class="ovr-badge">${ovr(p)}<small>OVERALL</small></span>
          <div class="col" style="gap:2px"><b>${POSITIONS[p.position].name}</b><span class="small muted">${nation.flag} ${h(nation.name)} · Pé ${p.foot.toLowerCase()}</span></div></div>
        <div class="kv">
          <span>Idade</span><b>${p.age}</b>
          <span>Potencial</span><b>${potentialLabel(p)}</b>
          <span>Valor de mercado</span><b>${money(marketValue(p))}</b>
          <span>Reputação</span><b>${Math.round(p.reputation)} · ${repLabel(p.reputation)}</b>
          <span>Estilo</span><b>${style(p)}/100</b>
          <span>Internacionalizações</span><b>${p.caps} (${p.intGoals} golos)</b>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>Atributos <span class="tiny muted" style="text-transform:none">(amarelo = mais importantes para a posição)</span></h3>
      ${ATTR_KEYS.map((k) => `<div class="attr-row"><span class="${top.includes(k) ? 'key-attr' : ''}">${ATTRS[k].name}</span>${bar(p.attrs[k], 99, p.attrs[k] >= 80 ? '' : p.attrs[k] >= 60 ? 'b' : 'y')}<b>${Math.floor(p.attrs[k])}</b></div>`).join('')}
      <p class="tiny muted" style="margin-top:10px">O overall é a média ponderada dos atributos segundo a posição. Treinos e minutos em jogo fazem subir; a partir dos 30 anos começa o declínio físico.</p>
    </div>
  </div>`;
}

// ---------- Liga ----------

function leagueTab(s) {
  const lid = app.ui.league || playerLeague(s);
  const league = s.world.leagues[lid];
  const st = standings(league);
  const myClub = s.player.contract.clubId;
  const n = st.length;
  const zone = (i) => {
    if (lid === 'pt1' && i >= n - 2) return 'red';
    if (lid === 'pt2' && i < 2) return 'green';
    if (i === 0) return 'yellow';
    return '';
  };
  const myLid = playerLeague(s);
  const upcoming = [];
  for (let r = s.world.week; r < Math.min(s.world.week + 5, s.world.leagues[myLid].fixtures.length); r++) {
    const f = findFixture(s.world, myClub, r);
    if (f) upcoming.push({ r, ...f });
  }
  const myResults = s.world.leagues[myLid].results.filter((r) => r.h === myClub || r.a === myClub).slice(-5).reverse();
  return `<div class="row" style="margin-bottom:10px">${LEAGUES.map((l) => `<button class="btn sm ${l.id === lid ? 'primary' : ''}" data-action="league" data-l="${l.id}">${l.flag} ${h(l.name)}</button>`).join('')}</div>
  <div class="grid side-grid">
    <div class="card" style="overflow:auto">
      <h3>${h(leagueById(lid).name)} ${seasonLabel(s.world.year)}</h3>
      <table><thead><tr><th>#</th><th>Clube</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GM</th><th class="num">GS</th><th class="num">DG</th><th class="num">Pts</th><th class="num">Força</th></tr></thead>
      <tbody>${st.map((r, i) => `<tr class="${r.id === myClub ? 'me' : ''}"><td class="${zone(i)}">${i + 1}</td><td>${badge(r.id, 18)} ${h(clubName(r.id))}</td><td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td><td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td><td class="num muted">${Math.round(s.world.clubRating[r.id])}</td></tr>`).join('')}</tbody></table>
      ${lid === 'pt1' ? '<p class="tiny muted">Os 2 últimos descem à Segunda Liga Lusa.</p>' : lid === 'pt2' ? '<p class="tiny muted">Os 2 primeiros (exceto equipas B) sobem à Liga Lusa.</p>' : ''}
    </div>
    <div class="col">
      <div class="card"><h3>Próximos jogos</h3>
        ${upcoming.map((f) => `<div class="row between small" style="margin-bottom:6px"><span class="muted">J${f.r + 1}</span><span>${f.home ? '🏟️' : '✈️'} ${badge(f.opp, 16)} ${h(clubName(f.opp))}</span><span class="muted">${Math.round(s.world.clubRating[f.opp])}</span></div>`).join('') || '<p class="muted small">—</p>'}
      </div>
      <div class="card"><h3>Últimos resultados</h3>
        ${myResults.map((r) => { const home = r.h === myClub; const us = home ? r.gh : r.ga, them = home ? r.ga : r.gh; const c = us > them ? 'green' : us < them ? 'red' : 'yellow'; return `<div class="row between small" style="margin-bottom:6px"><span>${home ? '🏟️' : '✈️'} ${h(clubName(home ? r.a : r.h))}</span><b class="${c}">${us}-${them}</b></div>`; }).join('') || '<p class="muted small">—</p>'}
      </div>
    </div>
  </div>
  ${leadersHtml(s, lid)}`;
}

const POS_SHORT = { GR: 'GR', PL: 'PL', EXT: 'EXT', MO: 'MO', MC: 'MC', DC: 'DC', LAT: 'LAT' };

function leaderTable(title, icon, rows, key, label) {
  return `<div class="card"><h3>${icon} ${title}</h3>
    ${rows.length ? `<table class="leaders"><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}">
      <td class="num muted">${i + 1}</td>
      <td><span class="ellipsis"><b>${h(r.name)}</b>${r.me ? ' <span class="pill g tiny">Tu</span>' : ''}</span><span class="tiny muted">${POS_SHORT[r.pos] || r.pos} · ${badge(r.clubId, 12)} ${h(clubName(r.clubId))}</span></td>
      <td class="num"><b>${r[key]}</b></td></tr>`).join('')}</tbody></table>` : `<p class="muted small">Ainda sem ${label}.</p>`}
  </div>`;
}

function leadersHtml(s, lid) {
  const L = leagueLeaders(s, lid, 10);
  return `<div class="grid g3" style="margin-top:14px">
    ${leaderTable('Melhores marcadores', '⚽', L.goals, 'g', 'golos')}
    ${leaderTable('Assistências', '🎯', L.assists, 'a', 'assistências')}
    ${leaderTable('Jogos sem sofrer', '🧤', L.cleanSheets, 'cs', 'jogos sem sofrer')}
  </div>`;
}

// ---------- Contrato & Agente ----------

function offerCard(s, o) {
  const lg = leagueById(s.world.clubLeague[o.clubId]);
  const agent = agentOf(s.player);
  return `<div class="card col ${o.renewal ? 'hl' : ''}">
    <div class="offer">${badge(o.clubId, 40)}<div><b>${h(clubName(o.clubId))}</b><div class="tiny muted">${lg.flag} ${h(lg.name)} · Força ${Math.round(s.world.clubRating[o.clubId])}${o.renewal ? ' · <span class="green">Renovação</span>' : ''}</div></div></div>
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
  <h2 style="margin-top:18px">Agentes</h2>
  <p class="small muted">Não és tu que escolhes o agente: quando a tua reputação se aproxima do nível de um agente melhor, ele <b>vem ter contigo</b> com uma proposta (chega às Mensagens). Um agente melhor fica com uma fatia maior do salário e dos patrocínios, mas consegue mais propostas, clubes melhores e salários mais altos.</p>
  <div class="grid g3">${AGENTS.map((a) => {
    const cur = a.id === p.agentId;
    const gap = a.minRep - 5 - p.reputation;
    const status = cur ? '' : a.level < agent.level ? '<span class="tiny muted">Abaixo do teu agente atual</span>'
      : gap > 0 ? `<span class="tiny muted">🔒 Ainda não te conhece — precisa de ver reputação ~${a.minRep - 5} (faltam ${Math.ceil(gap)})</span>`
      : '<span class="tiny green">👀 Está atento a ti. Pode contactar-te a qualquer momento.</span>';
    return `<div class="card col ${cur ? 'hl' : ''}">
      <div class="row between"><b>${h(a.name)}</b>${cur ? '<span class="pill g">Atual</span>' : ''}</div>
      <p class="small muted">${h(a.desc)}</p>
      <div class="kv small">
        <span>Comissão</span><b>${Math.round((cur ? agent.commission : a.commission) * 100)}%</b>
        <span>Alcance extra</span><b>+${a.reach}</b>
        <span>Salários</span><b>+${Math.round((a.wageMult - 1) * 100)}%</b>
        <span>Patrocínios</span><b>+${Math.round((a.sponsorMult - 1) * 100)}%</b>
        <span>Reputação mínima</span><b>${a.minRep}</b>
      </div>
      ${cur && a.level > 0 ? `<button class="btn danger sm" data-action="agent-fire">Dispensar agente</button>` : status}
    </div>`;
  }).join('')}</div>`;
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
    return `<tr><td><b>${h(b.name)}</b> <span class="tiny muted">${BRAND_CATS[b.cat]}</span></td><td>${planTxt}</td><td class="num">${money(sp.annual)}/época</td><td class="num">${seasonLabel(sp.endYear)}</td><td class="num">${sp.minRep}</td></tr>`;
  }).join('');
  return `<div class="grid g2">
    <div class="card"><h3>Imagem</h3>
      <div class="kv">
        <span>Estilo</span><b>${style(p)}/100</b>
        <span>Reputação</span><b>${Math.round(p.reputation)}</b>
        <span>Valor estimado de um patrocínio</span><b>~${money(sponsorAnnualValue(s, { prestige: 1 }))}/época</b>
        <span>Comissão do agente</span><b>${Math.round(agent.commission * 100)}%</b>
      </div>
      <p class="tiny muted" style="margin-top:8px">Mais estilo (carros, casa, relógios, gestor de imagem) e mais reputação = mais propostas e mais valiosas. As marcas de luxo exigem estilo mínimo.</p>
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
    ${active ? `<table><thead><tr><th>Marca</th><th>Plano</th><th class="num">Valor</th><th class="num">Até</th><th class="num">Rep. mín.</th></tr></thead><tbody>${active}</tbody></table>` : '<p class="muted small">Ainda sem patrocínios. Joga bem e trabalha a tua imagem.</p>'}
  </div>`;
}

function sponsorOfferHtml(s, m) {
  return `<div class="msg unread"><b>${h(m.title)}</b><p class="small">${richText(m.body)}</p>${sponsorPlansHtml(m)}</div>`;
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
        <span>Estilo</span><b>${style(p)}/100</b>
      </div>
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
  </div>
  ${p.trophies.length || p.awards.length ? `<div style="margin-top:12px">${p.trophies.map((t) => `<span class="trophy">🏆 ${h(t.name)} ${seasonLabel(t.year)}</span>`).join('')}${p.awards.map((t) => `<span class="trophy">🏅 ${h(t.name)} ${seasonLabel(t.year)}</span>`).join('')}</div>` : ''}
  <h3 style="margin-top:14px">Por temporada</h3>
  <div style="overflow:auto"><table><thead><tr><th>Época</th><th>Clube</th><th>Liga</th><th class="num">OVR</th><th class="num">Jogos</th><th class="num">Golos</th><th class="num">Assist.</th><th class="num">Desarmes</th><th class="num">Aéreos</th><th class="num">S/ sofrer</th><th class="num">Nota</th></tr></thead>
  <tbody>${all.map((x) => `<tr class="${x.current ? 'me' : ''}"><td>${seasonLabel(x.year)}${x.partial ? ' <span class="tiny muted">(até inverno)</span>' : ''}${x.current ? ' <span class="tiny muted">(atual)</span>' : ''}</td><td>${badge(x.clubId, 16)} ${h(clubName(x.clubId))}</td><td>${h(leagueById(x.leagueId).name)}</td><td class="num">${x.ovr}</td><td class="num">${x.apps}</td><td class="num">${x.goals}</td><td class="num">${x.assists}</td><td class="num">${x.tackles}</td><td class="num">${x.aerials}</td><td class="num">${x.cleanSheets || 0}</td><td class="num">${x.avgRating ? ratingTag(x.avgRating) : '–'}</td></tr>`).join('') || '<tr><td colspan="11" class="muted">Sem jogos ainda.</td></tr>'}</tbody></table></div>`;
}

// ---------- Defeso ----------

function offseasonTab(s) {
  const p = s.player;
  const r = s.seasonReport;
  const lastH = [...p.history].reverse().find((x) => x.year === s.world.year - 1);
  const can = canStartSeason(s);
  return `<div class="card hl">
    <h2>☀️ Fim da época ${seasonLabel(s.world.year - 1)}</h2>
    ${r ? `<p>${badge(r.clubId, 20)} ${h(clubName(r.clubId))} terminou em <b>${r.position}.º lugar</b> na ${h(leagueById(r.leagueId).name)}.</p>
      ${r.trophies.map((t) => `<span class="trophy">🏆 ${h(t)}</span>`).join('')}${r.awards.map((t) => `<span class="trophy">🏅 ${h(t)}</span>`).join('')}
      ${r.notes.map((n) => `<p class="small muted">• ${h(n)}</p>`).join('')}` : ''}
    ${lastH ? `<div class="kv" style="max-width:420px;margin-top:8px"><span>Jogos</span><b>${lastH.apps}</b><span>Golos / Assist.</span><b>${lastH.goals} / ${lastH.assists}</b><span>Nota média</span><span>${lastH.avgRating ? ratingTag(lastH.avgRating) : '–'}</span></div>` : ''}
    <p style="margin-top:10px">Tens agora <b>${p.age} anos</b> e overall <b>${ovr(p)}</b>. O mercado de verão está aberto.</p>
  </div>
  ${s.offers.length ? `<h2 style="margin-top:16px">Propostas (${s.offers.length})</h2><div class="grid g3">${s.offers.map((o) => offerCard(s, o)).join('')}</div>` : '<p class="muted" style="margin-top:14px">Sem propostas neste verão.</p>'}
  <div class="card row between" style="margin-top:16px">
    <div>${can ? `<p>Se não aceitares nenhuma proposta, continuas no ${h(clubName(p.contract.clubId))} (contrato até ${seasonLabel(p.contract.endYear)}).</p>` : '<p class="red">O teu contrato terminou. Tens de assinar por um clube para começar a época.</p>'}
      <p class="tiny muted">Podes também mudar de agente no separador Contrato & Agente antes de decidir.</p></div>
    <div class="row">
      ${p.age >= 33 ? '<button class="btn danger" data-action="retire">Terminar carreira</button>' : ''}
      <button class="btn primary big" data-action="start-season" ${can ? '' : 'disabled'}>Começar época ${seasonLabel(s.world.year)} →</button>
    </div>
  </div>`;
}

export function renderRetired(s) {
  const p = s.player;
  const apps = sum(p.history.map((x) => x.apps)), goals = sum(p.history.map((x) => x.goals)), assists = sum(p.history.map((x) => x.assists));
  const best = Math.max(...p.history.map((x) => x.ovr), ovr(p));
  const legacy = Math.round(best * 0.6 + p.trophies.length * 3 + p.awards.length * 4 + p.caps * 0.15 + p.reputation * 0.2);
  return `<div class="creator"><div class="card center col" style="align-items:center">
    <h1>👏 Fim de carreira</h1>
    <div class="avatar-stage">${avatarSvg(p.avatar, { size: 160 })}</div>
    <h2>${h(p.name)}</h2>
    <p class="muted">Retirou-se aos ${p.age} anos · Melhor overall: ${best}</p>
    <div class="kv" style="min-width:300px;text-align:left">
      <span>Jogos</span><b>${apps}</b><span>Golos</span><b>${goals}</b><span>Assistências</span><b>${assists}</b>
      <span>Troféus</span><b>${p.trophies.length}</b><span>Prémios</span><b>${p.awards.length}</b>
      <span>Internacionalizações</span><b>${p.caps}</b><span>Ganhos na carreira</span><b>${money(p.careerEarnings)}</b>
      <span>Pontuação de legado</span><b class="yellow">${legacy}</b>
    </div>
    <div>${p.trophies.map((t) => `<span class="trophy">🏆 ${h(t.name)} ${seasonLabel(t.year)}</span>`).join('')}${p.awards.map((t) => `<span class="trophy">🏅 ${h(t.name)} ${seasonLabel(t.year)}</span>`).join('')}</div>
    <button class="btn primary big" data-action="new-career">Nova carreira</button>
  </div></div>`;
}

// ---------- Decisões (modal) ----------

export function showDecision(msg) {
  let opts;
  if (msg.kind === 'coach') opts = COACH_OPTIONS[msg.data.kind];
  else opts = eventOptions(msg);
  openModal(`<h2>${h(msg.title)}</h2><p>${h(msg.body)}</p>
    <div class="opts">${opts.map((o) => `<button class="btn" data-action="decide" data-id="${msg.id}" data-opt="${o.id}">${h(o.label)}</button>`).join('')}</div>`);
}

export function checkBlocking() {
  const s = app.state;
  if (!s || s.phase !== 'week' && s.phase !== 'offseason') return;
  const m = blockingMessage(s);
  if (m && !document.querySelector('.modal')) showDecision(m);
}

// ---------- Ações ----------

register({
  tab: (d) => { app.tab = d.tab; app.render(); window.scrollTo(0, 0); },
  league: (d) => { app.ui.league = d.l; app.render(); },
  'plan-type': (d, el) => { const s = app.state; s.plan[+d.i].type = el.value; app.save(); app.render(); },
  'plan-int': (d, el) => { const s = app.state; s.plan[+d.i].intensity = el.value; app.save(); app.render(); },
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
    s.match = createMatch(s);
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
  'offer-reject': (d) => { const s = app.state; s.offers = s.offers.filter((x) => x.id !== d.id); app.save(); app.render(); },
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
  'start-season': () => { const s = app.state; if (!canStartSeason(s)) return; startNewSeason(s); app.save(); app.render(); window.scrollTo(0, 0); },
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
      <p class="tiny muted">As cores do clube só aparecem nos detalhes (botões, bordas, barras e destaques). Os fundos ficam neutros.</p>
      <h3 style="margin-top:14px">Gravação</h3>
      <div class="opts">
      <button class="btn" data-action="export">💾 Exportar gravação (ficheiro)</button>
      <label class="btn">📂 Importar gravação<input type="file" accept="application/json" data-change="import" hidden></label>
      <button class="btn danger" data-action="reset-ask">🗑️ Começar nova carreira</button>
      <button class="btn" data-action="close-modal">Fechar</button></div>
      <p class="tiny muted" style="margin-top:10px">O jogo grava automaticamente no browser depois de cada ação.</p>`);
  },
  'theme-mode': (d) => { savePrefs({ ...loadPrefs(), mode: d.mode }); app.render(); runAction('settings', document.body); },
  'theme-team': (d, el) => { savePrefs({ ...loadPrefs(), teamColor: el.checked }); app.render(); },
  export: () => exportSave(app.state),
  import: async (d, el) => {
    const f = el.files[0];
    if (!f) return;
    try { app.state = await importSave(f); ensureShop(app.state); ensureSquads(app.state.world); app.save(); closeModal(); app.render(); toast('Gravação importada.'); }
    catch { toast('Ficheiro inválido.'); }
  },
  'reset-ask': () => {
    openModal(`<h2>Apagar esta carreira?</h2><p>A carreira atual será apagada do browser. Exporta-a primeiro se a quiseres guardar.</p>
      <div class="row" style="margin-top:12px"><button class="btn danger" data-action="new-career-confirm">Apagar e recomeçar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'new-career-confirm': () => { closeModal(); app.state = null; clearSave(); initCreator(); app.render(); },
});
