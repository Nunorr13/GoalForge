// Carreira: reputação, papéis, salários, propostas, agente, patrocínios, treinador, eventos, fim de época.
import { CLUBS, LEAGUES, leagueById, B_PARENT } from './data/leagues.js';
import { AGENTS, BRANDS, BRAND_CATS, ROLES, ROLE_ORDER, NATIONS, POSITIONS, WEEK_DAYS } from './data/content.js';
import { createWorld, simulateRound, finishRemainingRounds, standings, endSeasonWorld, seasonLabel, findFixture } from './season.js';
import { ovr, initialAttrs, effects, style, weeklyUpkeep, ageSeason, addXp, applyBody, syncBootBoost } from './player.js';
import { checkAchievements } from './achievements.js';
import { ATTRS } from './data/content.js';
import { form } from './match.js';
import { clamp, rand, randInt, chance, pick, poisson, uid, money, avg, shuffle } from './utils.js';
import { inbox, blockingMessage } from './inbox.js';
import { countInterviewGame, maybeInterview, resolveInterview, gameImportance } from './interviews.js';
import { addTrait } from './playstyle.js';
import { dopingWeekly } from './doping.js';
import { worldCupPreview, worldCupNews } from './worldcup.js';
import { makeRandEvent, resolveRandEvent } from './randevents.js';
import { LEAGUE_RECORDS } from './data/records.js';
import { ensureShop, shopWeekly, refreshShop } from './shop.js';
import { weeklyNews, seasonEndNews, windowNews, isDerby, sponsorAd, addNews } from './news.js';
import { simulateCompsWeek, finishComps, compInfo, createSummer, finishSummer, summerComp, advanceSummer, calledUp, nationOf, userFixturesThisWeek, EURO_DEFS, CUP_DEFS, NAT_DEFS, isClubWcYear, createClubWorldCup, EU_TOP } from './comps.js';
import { computeSeasonAwards } from './awards.js';
import { checkBankruptcy, debtWeekly } from './legal.js';
import { getTeam } from './data/nations.js';

export { inbox, blockingMessage };

// A comissão pode ter sido negociada na proposta do agente (p.agentDeal)
// Ecrã de festejo (troféu grande) — mostrado pela interface
export function celebrate(state, c) {
  (state.celebrations = state.celebrations || []).push(c);
}

export const agentOf = (p) => {
  const a = AGENTS.find((x) => x.id === p.agentId) || AGENTS[0];
  return p.agentDeal && p.agentId !== 'none' ? { ...a, commission: p.agentDeal.commission } : a;
};
export const clubRating = (state, id) => state.world.clubRating[id];
export const playerLeague = (state) => state.world.clubLeague[state.player.contract.clubId];
export const seasonRounds = (state) => state.world.leagues[playerLeague(state)].fixtures.length;

export function newSeasonStats() {
  return { apps: 0, starts: 0, minutes: 0, goals: 0, assists: 0, tackles: 0, aerials: 0, keyPasses: 0, cleanSheets: 0, yellows: 0, reds: 0, ratings: [] };
}

const brandCat = (id) => BRANDS.find((b) => b.id === id)?.cat;

// ---------- Criação ----------

export function newGame(form) {
  const year = 2026;
  const world = createWorld(year);
  const player = {
    name: form.name, nation: form.nation, position: form.position, foot: form.foot, avatar: form.avatar,
    age: 17, attrs: initialAttrs(form.position, 50),
    potential: 0,
    energy: 100, injury: null, suspended: 0, reputation: 4, money: 2500,
    items: [], agentId: 'none', contract: null, sponsors: [], rumors: [],
    coachRelation: 55, fans: 50, recentRatings: [], trialGames: 0, transferRequest: false,
    season: newSeasonStats(), history: [], trophies: [], awards: [], caps: 0, intGoals: 0,
    careerEarnings: 0, retired: false,
  };
  applyBody(player, form.height, form.build);
  player.achievements = {};
  player.potential = Math.round(rand(78, 88) + rand(0, 4));
  player.potentialBase = player.potential;
  const state = {
    version: 1, world, player,
    plan: [
      { type: 'descanso', intensity: 'normal' },
      { type: 'finalizacao', intensity: 'normal' },
      { type: 'fisico', intensity: 'normal' },
      { type: 'passe', intensity: 'normal' },
      { type: 'recuperacao', intensity: 'leve' },
    ],
    phase: 'week', inbox: [], window: null, windowEnd: null, offers: [],
    lastMatch: null, lastWeek: null, created: Date.now(),
  };
  // plano inicial adaptado à posição
  const key = Object.entries(POSITIONS[form.position].weights).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const attrToTraining = { rem: 'finalizacao', pas: 'passe', dri: 'drible', vel: 'velocidade', fis: 'fisico', def: 'defesa', cab: 'aereo', res: 'resistencia' };
  state.plan[1].type = attrToTraining[key[0]];
  state.plan[2].type = attrToTraining[key[1]];
  state.plan[3].type = attrToTraining[key[2]];
  state.news = [];
  ensureShop(state);
  return state;
}

export function startOffers(state) {
  const p = state.player;
  const pool = Object.keys(state.world.clubLeague)
    .filter((id) => state.world.clubLeague[id] === 'pt2')
    .sort((a, b) => clubRating(state, a) - clubRating(state, b))
    .slice(0, 9);
  return shuffle(pool).slice(0, 3).map((clubId) => makeOffer(state, clubId, { years: 3, youth: true }));
}

// ---------- Papéis, salários, valor ----------

export function roleFor(ovrVal, rating, age) {
  const d = ovrVal - rating;
  if (d >= 4) return 'estrela';
  if (d >= 0) return 'titular';
  if (d >= -4) return 'rotacao';
  if (d >= -9 || age > 21) return 'suplente';
  return 'promessa';
}

export function baseWage(rating, role, rep) {
  return 300 * Math.exp((rating - 55) / 6.5) * ROLES[role].wage * (1 + rep / 100);
}

// Valor de mercado: nível (exponencial), idade, reputação e rendimento recente (golos, assistências, nota)
export function marketValue(p) {
  const o = ovr(p);
  const ageMult = p.age <= 21 ? 1.6 : p.age <= 25 ? 1.35 : p.age <= 28 ? 1 : p.age <= 31 ? 0.6 : 0.3;
  const s = p.season && p.season.apps >= 10 ? p.season : (p.history || []).filter((x) => !x.partial).slice(-1)[0];
  let perf = 1;
  if (s && s.apps) {
    const avgR = s.ratings ? (s.ratings.length ? avg(s.ratings) : 0) : s.avgRating || 0;
    perf += Math.min(1, (s.goals + s.assists * 0.6) / 40) * 0.6 + Math.max(0, avgR - 6.8) * 0.3;
  }
  const v = 2e5 * Math.exp((o - 60) / 5.2) * ageMult * (1 + p.reputation / 100) * perf;
  return Math.round(Math.min(v, 250e6) / 1000) * 1000;
}

export function makeOffer(state, clubId, opts = {}) {
  const p = state.player;
  const agent = agentOf(p);
  const rating = clubRating(state, clubId);
  let role = roleFor(ovr(p), rating, p.age);
  // renovação: o clube nunca oferece menos tempo de jogo (nem menos salário) do que o contrato atual
  const sameClubRenewal = opts.renewal && p.contract && p.contract.clubId === clubId;
  if (sameClubRenewal && ROLE_ORDER.indexOf(role) < ROLE_ORDER.indexOf(p.contract.role)) role = p.contract.role;
  // nenhum clube oferece um papel mais de 2 níveis abaixo do atual (ex.: estrela -> no mínimo rotação)
  const curIdx = p.contract?.role ? ROLE_ORDER.indexOf(p.contract.role) : -1;
  if (curIdx >= 0 && ROLE_ORDER.indexOf(role) < curIdx - 2) role = ROLE_ORDER[curIdx - 2];
  let wage = Math.round(baseWage(rating, role, p.reputation) * agent.wageMult * rand(0.9, 1.12) / 10) * 10;
  if (sameClubRenewal) wage = Math.max(wage, Math.round(p.contract.wage * rand(1.02, 1.12) / 10) * 10);
  const years = opts.years || (p.age >= 31 ? randInt(1, 2) : randInt(2, 5));
  return {
    id: uid(), clubId, role, wage, years,
    signingBonus: Math.round(wage * randInt(3, 10) / 100) * 100,
    fee: opts.free ? 0 : Math.round(marketValue(p) * rand(0.85, 1.3) / 1000) * 1000,
    negotiated: false, renewal: !!opts.renewal,
  };
}

// Até que nível de clube o jogador consegue chegar
export function reachInfo(state) {
  const p = state.player;
  const agent = agentOf(p);
  const cur = p.contract ? clubRating(state, p.contract.clubId) : 55;
  const o = ovr(p);
  const season = p.season.ratings.length >= 5 ? avg(p.season.ratings) : (p.lastSeasonAvg || form(p));
  const image = controversy(p);
  const byRep = 55 + p.reputation / 2 + agent.reach - image / 20;
  const bySkill = o + 7 + (p.age <= 21 ? 3 : 0) + agent.reach / 2;
  const byJump = cur + 7 + Math.max(0, (season - 6.9) * 9) + agent.reach / 2;
  return { max: Math.min(byRep, bySkill, byJump), byRep, bySkill, byJump, cur, image };
}

// Soma da controvérsia dos patrocínios ativos (0 = imagem limpa)
export function controversy(p) {
  return (p.sponsors || []).reduce((s, sp) => s + (BRANDS.find((b) => b.id === sp.brandId)?.controversy || 0), 0);
}

export function generateOffers(state, kind) {
  const p = state.player;
  const agent = agentOf(p);
  const { max, cur } = reachInfo(state);
  const freeAgent = !p.contract || p.contract.endYear < state.world.year;
  const seasonAvg = p.season.ratings.length >= 5 ? avg(p.season.ratings) : (p.lastSeasonAvg || form(p));
  const leagueNow = p.contract ? state.world.clubLeague[p.contract.clubId] : 'pt2';
  const countryNow = leagueById(leagueNow).country;
  const min = freeAgent ? max - 16 : cur - 4;

  const blacklist = new Set(p.blacklist || []);
  let pool = Object.keys(state.world.clubRating).filter((id) => {
    if (p.contract && id === p.contract.clubId) return false;
    if (blacklist.has(id)) return false;
    const r = clubRating(state, id);
    if (r > max || r < min) return false;
    if (ovr(p) < r - 11) return false;
    if (kind === 'inverno') {
      const c = leagueById(state.world.clubLeague[id]).country;
      if (c !== countryNow && !chance(0.15)) return false;
    }
    return true;
  });

  let lambda = 0.4 + p.reputation / 50 + agent.offers + (p.transferRequest ? 1 : 0) + Math.max(0, seasonAvg - 6.8) * 2;
  // patrocínios controversos afastam clubes (sobretudo os grandes)
  const image = controversy(p);
  lambda *= 1 - Math.min(0.5, image / 250);
  if (image > 60) pool = pool.filter((id) => clubRating(state, id) < 80 || chance(0.3));
  if (kind === 'inverno') lambda *= seasonAvg >= 7 || p.transferRequest ? 0.6 : 0.2;
  let n = Math.min(5, poisson(lambda));
  if (freeAgent) n = Math.max(n, 2);

  const offers = [];
  // clubes que já apareceram em rumores têm mais hipóteses de avançar
  const rumored = new Set((p.rumors || []).map((r) => r.clubId));
  const weights = pool.map((id) => Math.exp((clubRating(state, id) - cur) / 5) * (rumored.has(id) ? 2.5 : 1));
  while (offers.length < n && pool.length) {
    const total = weights.reduce((s, w) => s + w, 0);
    let r = Math.random() * total, i = 0;
    for (; i < pool.length; i++) { r -= weights[i]; if (r <= 0) break; }
    i = Math.min(i, pool.length - 1);
    offers.push(makeOffer(state, pool[i], { free: freeAgent }));
    pool.splice(i, 1); weights.splice(i, 1);
  }
  // fallback: agente livre tem sempre alguma proposta
  if (freeAgent && offers.length < 2) {
    const fallback = Object.keys(state.world.clubRating)
      .filter((id) => clubRating(state, id) <= ovr(p) + 2 && !offers.some((o) => o.clubId === id) && !blacklist.has(id) && id !== p.contract?.clubId)
      .sort((a, b) => clubRating(state, b) - clubRating(state, a)).slice(0, 6);
    for (const id of shuffle(fallback).slice(0, 2 - offers.length)) offers.push(makeOffer(state, id, { free: true }));
    // último recurso: os clubes mais modestos que não estejam na lista negra
    if (offers.length < 2) {
      const modest = Object.keys(state.world.clubRating)
        .filter((id) => !offers.some((o) => o.clubId === id) && !blacklist.has(id) && id !== p.contract?.clubId)
        .sort((a, b) => clubRating(state, a) - clubRating(state, b)).slice(0, 8);
      for (const id of shuffle(modest).slice(0, 2 - offers.length)) offers.push(makeOffer(state, id, { free: true }));
    }
  }
  return offers;
}

// Sem clube e sem propostas (recusou todas): o agente volta ao mercado e arranja novas
export function askAgentForOffers(state) {
  const p = state.player;
  state.offers = generateOffers(state, state.phase === 'freeagent' ? 'livre' : 'verao');
  state.agentCalls = (state.agentCalls || 0) + 1;
  const by = agentOf(p).level ? agentOf(p).name : 'Mercado';
  inbox(state, '📞 Novas propostas', state.offers.length
    ? `Voltei a ligar a vários clubes. Há **${state.offers.length} proposta(s)** novas à tua espera — desta vez pensa bem antes de recusar.`
    : 'Liguei a toda a gente, mas por agora ninguém quer avançar. Tenta outra vez daqui a pouco.', 'info', null, by);
  return state.offers.length;
}

export function negotiate(state, offer) {
  const agent = agentOf(state.player);
  offer.negotiated = true;
  const ok = chance(0.3 + agent.level * 0.06);
  if (ok) {
    const idx = ROLE_ORDER.indexOf(offer.role);
    if (chance(0.35) && idx < ROLE_ORDER.length - 1 && idx >= 1) {
      offer.role = ROLE_ORDER[idx + 1];
      offer.wage = Math.round(offer.wage * 1.15 / 10) * 10;
      return { result: 'ok', text: `O teu agente conseguiu a promessa de mais tempo de jogo (${ROLES[offer.role].short}) e um aumento.` };
    }
    offer.wage = Math.round(offer.wage * rand(1.1, 1.22) / 10) * 10;
    offer.signingBonus = Math.round(offer.signingBonus * 1.3 / 100) * 100;
    return { result: 'ok', text: 'O teu agente conseguiu melhorar o salário e o prémio de assinatura.' };
  }
  if (chance(0.3 - agent.level * 0.022)) return { result: 'withdrawn', text: 'O clube não gostou das exigências e retirou a proposta.' };
  return { result: 'same', text: 'O clube manteve a proposta original.' };
}

function closeSeasonEntry(state, partial) {
  const p = state.player;
  const s = p.season;
  if (!p.contract) return;
  if (s.apps === 0 && partial) return;
  p.history.push({
    year: state.world.year, clubId: p.contract.clubId, leagueId: state.world.clubLeague[p.contract.clubId],
    apps: s.apps, starts: s.starts, minutes: s.minutes, goals: s.goals, assists: s.assists,
    tackles: s.tackles, aerials: s.aerials, cleanSheets: s.cleanSheets,
    avgRating: s.ratings.length ? Math.round(avg(s.ratings) * 100) / 100 : null,
    ovr: ovr(p), partial,
  });
  p.season = newSeasonStats();
}

export function acceptOffer(state, offer) {
  const p = state.player;
  const agent = agentOf(p);
  const sameClub = p.contract && p.contract.clubId === offer.clubId;
  if (p.contract && !sameClub && state.phase !== 'offseason') closeSeasonEntry(state, true);
  const startYear = state.phase === 'offseason' ? state.world.year : state.world.year;
  p.contract = {
    clubId: offer.clubId, wage: offer.wage, role: offer.role,
    endYear: startYear + offer.years - 1, signedYear: startYear, fee: offer.fee,
  };
  const bonusNet = offer.signingBonus * (1 - agent.commission);
  p.money += bonusNet;
  p.careerEarnings += bonusNet;
  if (!sameClub) {
    p.captain = null;
    p.coachRelation = 55;
    p.trialGames = 0;
    p.transferRequest = false;
    p.recentRatings = p.recentRatings.slice(-3);
    if (offer.fee > 0) p.reputation = clamp(p.reputation + Math.log10(offer.fee / 1e5 + 1) * 2, 0, 100);
  }
  state.offers = [];
  const club = CLUBS[offer.clubId];
  inbox(state, sameClub ? 'Renovação assinada' : `Bem-vindo ao ${club.name}!`,
    sameClub
      ? `É com satisfação que confirmamos a renovação do teu contrato com o ${club.name} até **${seasonLabel(p.contract.endYear)}**. Novo salário: **${money(offer.wage)}/semana**.`
      : `Bem-vindo à família do **${club.name}**! O teu contrato é válido até **${seasonLabel(p.contract.endYear)}**, com o papel de **${ROLES[offer.role].name}** e um salário de **${money(offer.wage)}/semana**. O prémio de assinatura de **${money(bonusNet)}** (já descontada a comissão do agente) foi transferido para a tua conta.${offer.fee ? ` O valor da transferência foi de ${money(offer.fee)}.` : ''}\n\nApresenta-te no centro de treinos na segunda-feira às 9h.`,
    'info', null, `Direção Desportiva · ${club.name}`);
}

// ---------- Reputação ----------

export function updateReputation(state, match) {
  const p = state.player;
  const lg = compInfo(match.compId || match.fx.leagueId);
  if (match.rating === null) {
    if (match.national || match.fx.kind !== 'league') return 0;
    p.reputation = clamp(p.reputation - 0.25, 0, 100);
    return 0;
  }
  const before = p.reputation;
  let target = lg.repBase + (match.rating - 6.5) * 12 + match.stats.goals * 6 + match.stats.assists * 4 + (match.teamRating - 75) * 0.5;
  // jogos europeus e da seleção têm mais visibilidade
  const stage = lg.kind === 'euro' || lg.kind === 'national' ? 1.4 : lg.kind === 'cup' ? 0.9 : 1;
  const group = POSITIONS[p.position].group;
  if (group === 'DEF' && match.score.them === 0 && match.minutesPlayed >= 60) target += 6;
  if (group !== 'ATA') target += match.stats.tackles * 0.8 + match.stats.keyPasses * 1.5 + match.stats.aerials * 0.5;
  // dérbis contam mais para a reputação e a dobrar para os adeptos
  const derby = isDerby(match.fx.h, match.fx.a);
  const w = 0.051 * clamp(match.minutesPlayed / 90, 0.3, 1) * (derby ? 1.5 : 1) * stage * (p.captain ? 1.15 : 1);
  p.reputation = clamp(p.reputation + (target - p.reputation) * w, 0, 100);
  const fansDelta = ((match.rating - 6.5) * 1.5 + match.stats.goals) * (derby ? 2 : 1);
  p.fans = clamp(p.fans + (fansDelta < 0 && p.perks?.idolo ? fansDelta / 2 : fansDelta), 0, 100); // perk Ídolo: maus jogos custam metade
  return p.reputation - before;
}

export function repLabel(r) {
  if (r < 10) return 'Desconhecido';
  if (r < 25) return 'Promessa local';
  if (r < 40) return 'Conhecido no país';
  if (r < 55) return 'Destaque nacional';
  if (r < 68) return 'Nome europeu';
  if (r < 80) return 'Estrela internacional';
  if (r < 90) return 'Superestrela';
  return 'Lenda viva';
}

// ---------- Mensagens ----------


// ---------- Treinador ----------

// forLoss: para descer de papel conta a forma de mais jogos (8) e pesa menos — 2-3 jogos maus já não chegam
function targetRole(state, forLoss = false) {
  const p = state.player;
  const last = p.recentRatings.slice(-8);
  const f = forLoss ? (last.length ? last.reduce((a, b) => a + b, 0) / last.length : 6.6) : form(p);
  const score = ovr(p) - clubRating(state, p.contract.clubId) + (f - 6.6) * (forLoss ? 2.5 : 4) + (p.coachRelation - 50) / 12;
  return roleFor(score + clubRating(state, p.contract.clubId), clubRating(state, p.contract.clubId), p.age);
}

function coachReview(state) {
  const p = state.player;
  const cur = ROLE_ORDER.indexOf(p.contract.role);
  let tgt = ROLE_ORDER.indexOf(targetRole(state));
  if (tgt < cur) tgt = Math.min(cur, ROLE_ORDER.indexOf(targetRole(state, true)));
  const club = CLUBS[p.contract.clubId];
  if (tgt >= cur) p.roleWarning = 0;
  if (tgt === cur) return;
  // antes de descer de papel, o treinador avisa primeiro (só desce na revisão seguinte se nada mudar)
  if (tgt < cur && !p.roleWarning) {
    p.roleWarning = 1;
    inbox(state, 'Aviso do treinador', `"Não estou satisfeito com as tuas últimas exibições. Continuas como ${ROLES[p.contract.role].name}, mas se não melhorares nas próximas semanas vou ter de mexer na equipa."`, 'info', null, `Treinador · ${club.name}`);
    return;
  }
  p.roleWarning = 0;
  const newRole = ROLE_ORDER[cur + (tgt > cur ? 1 : -1)];
  if (tgt > cur) {
    inbox(state, 'O treinador quer falar contigo',
      `"Tenho estado atento ao teu trabalho. A partir de agora vais ter um papel maior: ${ROLES[newRole].name}. Não me desiludas."`,
      'coach', { kind: 'promo', newRole, club: club.id });
  } else {
    inbox(state, 'Conversa com o treinador',
      `"As tuas últimas exibições não chegam. Vou passar-te para ${ROLES[newRole].name}. Mostra-me nos treinos que estou enganado."`,
      'coach', { kind: 'demote', newRole, club: club.id });
  }
}

export const COACH_OPTIONS = {
  promo: [
    { id: 'grato', label: 'Obrigado, mister. Vou dar tudo.' },
    { id: 'tempo', label: 'Já era tempo.' },
  ],
  demote: [
    { id: 'aceito', label: 'Aceito. Vou trabalhar mais.' },
    { id: 'discordo', label: 'Discordo. Mereço jogar — dê-me 3 jogos.' },
    { id: 'sair', label: 'Então quero sair na próxima janela.' },
  ],
};

export function resolveCoach(state, msg, optId) {
  const p = state.player;
  const d = msg.data;
  msg.resolved = true;
  let text = '';
  if (d.kind === 'promo') {
    p.contract.role = d.newRole;
    if (optId === 'grato') { p.coachRelation = clamp(p.coachRelation + 6, 0, 100); text = 'O treinador sorri. A relação melhorou.'; }
    else { p.coachRelation = clamp(p.coachRelation - 4, 0, 100); p.reputation = clamp(p.reputation + 0.5, 0, 100); text = 'O treinador levanta a sobrancelha, mas mantém a decisão.'; }
  } else {
    if (optId === 'aceito') { p.contract.role = d.newRole; p.coachRelation = clamp(p.coachRelation + 5, 0, 100); text = 'O treinador aprecia a atitude. Relação melhorou.'; }
    else if (optId === 'discordo') {
      if (chance(0.35 + (p.coachRelation - 50) / 100)) { p.trialGames = 3; text = 'O treinador cede: vais ser titular nos próximos 3 jogos. Aproveita!'; }
      else { addTrait(p, 'clashes'); p.contract.role = d.newRole; p.coachRelation = clamp(p.coachRelation - 10, 0, 100); text = 'O treinador não gostou. Papel reduzido e relação piorou.'; }
    } else {
      addTrait(p, 'clashes'); p.contract.role = d.newRole; p.transferRequest = true; p.coachRelation = clamp(p.coachRelation - 15, 0, 100);
      p.fans = clamp(p.fans - 6, 0, 100);
      text = 'Pedido de transferência feito. Mais clubes vão saber que estás disponível, mas os adeptos não gostaram.';
    }
  }
  msg.answer = text;
  return text;
}

// ---------- Eventos aleatórios ----------

const EVENTS = {
  fixing: {
    title: 'Uma proposta suspeita',
    body: () => '',
    options: [
      { id: 'aceitar', label: 'Aceitar o dinheiro e facilitar no próximo jogo' },
      { id: 'recusar', label: 'Recusar e ir embora' },
      { id: 'denunciar', label: 'Recusar e denunciar às autoridades' },
    ],
  },
  entrevista: {
    title: 'Entrevista na flash',
    body: (s) => `Depois do jogo, um jornalista pergunta: "Como explica esta exibição?"`,
    options: [
      { id: 'humilde', label: 'Mérito da equipa, eu só ajudei.' },
      { id: 'confiante', label: 'Estou a jogar ao meu melhor nível e quero mais.' },
      { id: 'polemico', label: 'Se o mister me pusesse sempre, era assim todos os jogos.' },
    ],
  },
  critica: {
    title: 'Imprensa crítica',
    body: () => 'Um jornal diz que "não tens nível para este clube". As redes sociais estão em polvorosa.',
    options: [
      { id: 'ignorar', label: 'Ignorar e responder em campo.' },
      { id: 'responder', label: 'Responder nas redes sociais.' },
    ],
  },
  festa: {
    title: 'Convite para uma festa',
    body: () => 'Um colega convida-te para uma festa exclusiva esta semana. Vai estar muita gente conhecida.',
    options: [
      { id: 'ir', label: 'Ir à festa (-25 energia, +carisma/fama)' },
      { id: 'recusar', label: 'Recusar e descansar.' },
    ],
  },
  caridade: {
    title: 'Pedido de uma instituição',
    body: (s) => `Uma instituição de crianças da tua terra pede um donativo de ${money(charityAmount(s))}.`,
    options: [
      { id: 'doar', label: 'Doar' },
      { id: 'recusar', label: 'Agora não.' },
    ],
  },
  lenda: {
    title: 'Treino com uma lenda',
    body: (s) => `Um antigo internacional oferece-se para te dar treino individual por ${money(legendCost(s))}.`,
    options: [
      { id: 'aceitar', label: 'Aceitar (+atributos)' },
      { id: 'recusar', label: 'Recusar.' },
    ],
  },
};
const charityAmount = (s) => Math.max(500, Math.round(s.player.money * 0.05 / 100) * 100);
const legendCost = (s) => Math.max(2000, Math.round(s.player.contract.wage * 3 / 100) * 100);

function maybeEvent(state, match) {
  const p = state.player;
  let ev = null;
  if (match && match.rating !== null && match.rating <= 5.4 && chance(0.4)) ev = 'critica';
  else if (chance(0.09)) {
    // eventos aleatórios do dia a dia (balneário, imprensa, redes sociais...)
    const re = makeRandEvent(state);
    inbox(state, re.title, re.body, 'event', re.data, 'Balneário');
    return;
  } else if (chance(0.1)) ev = pick(['festa', 'caridade', 'lenda']);
  if (!ev) return;
  if (ev === 'caridade' && p.money < 3000) return;
  if (ev === 'lenda' && p.money < legendCost(state)) return;
  const e = EVENTS[ev];
  inbox(state, e.title, e.body(state), 'event', { ev, amount: ev === 'caridade' ? charityAmount(state) : ev === 'lenda' ? legendCost(state) : 0 });
}

export const eventOptions = (msg) => msg.data.options || EVENTS[msg.data.ev].options;

export function resolveEvent(state, msg, optId) {
  const p = state.player;
  msg.resolved = true;
  const r = (k, v) => { p[k] = clamp(p[k] + v, 0, 100); };
  let t = '';
  switch (msg.data.ev) {
    case 'rand':
      t = resolveRandEvent(state, msg, optId);
      break;
    case 'interview':
      t = resolveInterview(state, msg, optId);
      break;
    case 'entrevista':
      if (optId === 'humilde') { r('coachRelation', 3); r('fans', 3); t = 'O balneário e os adeptos adoraram a humildade.'; }
      else if (optId === 'confiante') { r('reputation', 1.5); t = 'A frase correu o país. A tua reputação subiu.'; }
      else { addTrait(p, 'clashes'); r('reputation', 2.5); r('coachRelation', -8); r('fans', -2); t = 'Manchetes por todo o lado... o treinador não achou graça.'; }
      break;
    case 'critica':
      if (optId === 'ignorar') { r('coachRelation', 2); t = 'Postura profissional. O treinador gostou.'; }
      else if (chance(0.5)) { r('fans', 4); r('reputation', 0.5); t = 'A resposta foi bem recebida pelos adeptos.'; }
      else { r('fans', -4); r('coachRelation', -3); t = 'A resposta piorou as coisas.'; }
      break;
    case 'festa':
      if (optId === 'ir') { addTrait(p, 'parties'); p.energy = clamp(p.energy - 25, 0, 100); r('reputation', 0.8); r('coachRelation', -2); t = 'Noite memorável... e cansativa.'; }
      else { p.energy = clamp(p.energy + 5, 0, 100); t = 'Ficaste em casa a descansar.'; }
      break;
    case 'caridade':
      if (optId === 'doar') { addTrait(p, 'charity'); p.money -= msg.data.amount; r('fans', 6); r('reputation', 1.2); t = 'O gesto foi noticiado. Os adeptos adoram-te.'; }
      else t = 'Ficou para outra altura.';
      break;
    case 'fixing':
      if (optId === 'aceitar') {
        addTrait(p, 'fixing');
        p.money += msg.data.amount;
        state.fixing = { amount: msg.data.amount };
        t = 'Aceitaste. O dinheiro já está na tua conta... e no próximo jogo vais ter de "facilitar". Espero que ninguém repare.';
      } else if (optId === 'denunciar') {
        r('reputation', 1.5); r('fans', 4); r('coachRelation', 2);
        addNews(state, 'jogador', `${p.name} denuncia tentativa de manipulação`, `O jogador recusou um suborno e entregou o caso às autoridades. **Atitude exemplar**, dizem os adeptos.`);
        t = 'Denunciaste o caso. A tua imagem saiu reforçada.';
      } else t = 'Recusaste e foste embora. Ninguém precisa de saber.';
      break;
    case 'lenda':
      if (optId === 'aceitar') {
        p.money -= msg.data.amount;
        const keys = Object.entries(POSITIONS[p.position].weights).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
        for (const k of keys) addXp(p, k, 1.6);
        t = 'Sessões intensas, aprendeste muito. Atributos-chave melhoraram.';
      } else t = 'Recusaste a oferta.';
      break;
  }
  msg.answer = t;
  return t;
}

// ---------- Patrocínios ----------

export function sponsorAnnualValue(state, brand) {
  const p = state.player;
  return 450 * Math.exp(p.reputation / 13.5) * (1 + style(p) / 150) * brand.prestige * agentOf(p).sponsorMult * (1 + (brand.controversy || 0) / 120) * (p.perks?.estrela ? 1.1 : 1);
}

function maybeSponsorOffer(state) {
  const p = state.player;
  const st = style(p);
  const fx = effects(p);
  // menos propostas, contratos mais longos, no máximo 5 patrocinadores e nunca duas marcas da mesma categoria
  const pending = state.inbox.filter((m) => m.kind === 'sponsor' && !m.resolved).length;
  if (p.sponsors.length + pending >= MAX_SPONSORS) return;
  const pOffer = 0.05 + p.reputation / 320 + st / 450 + fx.sponsor * 0.6;
  if (!chance(pOffer)) return;
  const activeCats = new Set(p.sponsors.map((s) => BRANDS.find((b) => b.id === s.brandId).cat));
  const pendingCats = new Set(state.inbox.filter((m) => m.kind === 'sponsor' && !m.resolved).map((m) => m.data.cat));
  const eligible = BRANDS.filter((b) => p.reputation >= b.minRep && st >= (b.minStyle || 0) && !activeCats.has(b.cat) && !pendingCats.has(b.cat));
  if (!eligible.length) return;
  const brand = eligible.sort((a, b) => b.minRep - a.minRep)[chance(0.6) ? 0 : randInt(0, eligible.length - 1)];
  const annual = Math.round(sponsorAnnualValue(state, brand) * rand(0.85, 1.15) / 100) * 100;
  const years = randInt(2, 5);
  const minRep = Math.max(0, Math.round(p.reputation - randInt(8, 15)));
  const plans = [
    { id: 'semanal', label: 'Pagamento semanal', total: annual, upfront: 0 },
    { id: 'mensal', label: 'Pagamento mensal', total: annual * 1.03, upfront: 0 },
    { id: 'anual', label: 'Pagamento anual (fim de época)', total: annual * 1.12, upfront: 0 },
    { id: 'entrada', label: 'Entrada + mensal', total: annual * 0.92, upfront: 0.35 },
  ];
  inbox(state, `Proposta de patrocínio: ${brand.name}`,
    `A ${brand.name} (${BRAND_CATS[brand.cat]}) quer associar-se a ti por ${years} época(s). O contrato é rescindido se a tua reputação cair abaixo de ${minRep}.`,
    'sponsor', { brandId: brand.id, cat: brand.cat, annual, years, minRep, plans, expires: state.world.week + 4, expiresYear: state.world.year });
}

export const MAX_SPONSORS = 5;

export function sponsorConflict(state, brandId) {
  const p = state.player;
  const b = BRANDS.find((x) => x.id === brandId);
  if (p.sponsors.length >= MAX_SPONSORS) return `Já tens ${MAX_SPONSORS} patrocinadores, o máximo permitido.`;
  const clash = p.sponsors.map((s) => BRANDS.find((x) => x.id === s.brandId)).find((x) => x && x.cat === b.cat);
  if (clash) return `Conflito de interesses: já és patrocinado pela ${clash.name} (${BRAND_CATS[b.cat]}).`;
  return null;
}

export function acceptSponsor(state, msg, planId) {
  const p = state.player;
  const d = msg.data;
  const conflict = sponsorConflict(state, d.brandId);
  if (conflict) return conflict;
  const plan = d.plans.find((x) => x.id === planId);
  const agent = agentOf(p);
  const sp = {
    id: uid(), brandId: d.brandId, plan: planId, annual: Math.round(plan.total), years: d.years,
    endYear: state.world.year + d.years - 1, minRep: d.minRep, weeksPaid: 0,
  };
  if (plan.upfront) {
    const up = Math.round(plan.total * d.years * plan.upfront);
    sp.upfrontPaid = up;
    const net = up * (1 - agent.commission);
    p.money += net; p.careerEarnings += net;
  }
  p.sponsors.push(sp);
  sponsorAd(state, d.brandId, true);
  const brand = BRANDS.find((b) => b.id === d.brandId);
  // chuteiras: o bónus de atributos só se descobre agora, no email da marca
  if (brand.cat === 'chuteiras') {
    const applied = syncBootBoost(p, brandCat);
    if (applied && Object.keys(applied).length) {
      const list = Object.entries(applied).filter(([, v]) => v > 0).map(([k, v]) => `**+${v} ${ATTRS[k].name}**`).join(', ');
      inbox(state, `👟 As tuas novas chuteiras ${brand.name}`, `Bem-vindo à família **${brand.name}**! As nossas chuteiras foram feitas à tua medida e vais senti-las logo no primeiro treino: ${list}.\n\nO bónus dura enquanto o contrato estiver ativo.`, 'info', null, brand.name);
    } else {
      inbox(state, `👟 Chuteiras ${brand.name}`, `Bem-vindo à família **${brand.name}**! As tuas chuteiras novas já estão no balneário.`, 'info', null, brand.name);
    }
  }
  if (brand.controversy) {
    p.fans = clamp(p.fans - brand.controversy / 5, 0, 100);
    addNews(state, 'jogador', `Polémica: ${p.name} patrocinado pela ${brand.name}`, `A escolha está a dividir os adeptos (**${brand.controversy}% de controvérsia**). Há quem diga que os clubes grandes não vão gostar.`);
  }
  msg.resolved = true;
  msg.answer = `Contrato assinado (${plan.label}).`;
  return null;
}

export function rejectMessage(msg) {
  msg.resolved = true;
  msg.answer = 'Recusado.';
}

// Pagamentos semanais de patrocínio (devolve total bruto)
function sponsorWeekly(state) {
  const p = state.player;
  const weeks = seasonRounds(state);
  let total = 0;
  for (const sp of p.sponsors) {
    sp.weeksPaid++;
    if (sp.plan === 'semanal') total += sp.annual / weeks;
    else if (sp.plan === 'mensal' && sp.weeksPaid % 4 === 0) total += sp.annual / (weeks / 4);
    else if (sp.plan === 'entrada' && sp.weeksPaid % 4 === 0) total += (sp.annual * 0.65) / (weeks / 4);
  }
  return total;
}

function checkSponsorReputation(state) {
  const p = state.player;
  const lost = p.sponsors.filter((s) => p.reputation < s.minRep);
  for (const s of lost) {
    const b = BRANDS.find((x) => x.id === s.brandId);
    inbox(state, `${b.name} rescindiu o patrocínio`, `Lamentamos informar que, como a tua reputação caiu abaixo de **${s.minRep}**, a ${b.name} decidiu **terminar o contrato de patrocínio** com efeito imediato.`, 'info', null, `${b.name} · Marketing`);
  }
  p.sponsors = p.sponsors.filter((s) => p.reputation >= s.minRep);
}

// ---------- Seleção ----------

// Jogos extra da semana (taça, Europa, seleção). Envia a mensagem de convocatória quando há jogos da seleção.
export function prepareWeekQueue(state) {
  const queue = userFixturesThisWeek(state, ovr(state.player));
  const nat = queue.filter((f) => f.national);
  if (nat.length) {
    const team = getTeam(nationOf(state));
    inbox(state, `${team.name}: estás convocado!`,
      `O selecionador chamou-te para os próximos jogos da **${team.name}** (${compInfo(nat[0].compId).name}): ${nat.map((f) => `**${getTeam(f.h === f.teamId ? f.a : f.h).name}**`).join(' e ')}. Apresenta-te depois do jogo do clube.`,
      'info', null, `Federação · ${team.name}`);
  }
  return queue;
}

// ---------- Fluxo semanal ----------

// Depois do jogo: finanças, reputação, treinador, eventos, janelas, avançar jornada.
// ---------- Equipa B: chamadas à equipa principal ----------
// Mérito na equipa B, conforme a posição (estatísticas da época). Ex.: ponta de lança com
// mais de 0,7 golos por jogo e nota acima de 7,0. Devolve o motivo ou null.
export function bTeamMerit(p) {
  const s = p.season;
  const n = s.apps;
  if (n < 8) return null;
  const r = avg(s.ratings);
  const per = (x) => x / n;
  const f2 = (x) => x.toFixed(2).replace('.', ',');
  const ok = {
    PL: per(s.goals) >= 0.7 && r >= 7.0 && `${f2(per(s.goals))} golos por jogo`,
    EXT: (per(s.goals) >= 0.45 || per(s.goals + s.assists) >= 0.75) && r >= 7.0 && `${f2(per(s.goals + s.assists))} golos+assistências por jogo`,
    MO: per(s.goals + s.assists) >= 0.6 && r >= 7.0 && `${f2(per(s.goals + s.assists))} golos+assistências por jogo`,
    MC: r >= 7.1 && per(s.tackles + s.keyPasses) >= 2.5 && `${f2(per(s.tackles + s.keyPasses))} desarmes+passes-chave por jogo`,
    LAT: r >= 7.0 && per(s.tackles + s.assists * 3) >= 2 && `${f2(per(s.tackles))} desarmes e ${s.assists} assistências`,
    DC: r >= 7.0 && (per(s.tackles + s.aerials) >= 4 || per(s.cleanSheets) >= 0.35) && `${f2(per(s.tackles + s.aerials))} desarmes+duelos aéreos por jogo`,
  }[p.position];
  if (ok) return `${ok} e nota média ${r.toFixed(1).replace('.', ',')}`;
  if (n >= 12 && r >= 7.4) return `nota média ${r.toFixed(1).replace('.', ',')} em ${n} jogos`;
  return null;
}

function offerPromotion(state, parent, why) {
  if (state.inbox.some((m) => m.kind === 'firstteam' && !m.resolved)) return;
  const offer = makeOffer(state, parent, { years: 3, free: true });
  offer.fee = 0;
  inbox(state, `Promoção à equipa principal do ${CLUBS[parent].name}`,
    `Os números não mentem: **${why}**. Queremos que subas de vez à equipa principal. Proposta: papel de **${ROLES[offer.role].name}**, **${money(offer.wage)}/semana** durante **${offer.years} épocas**.`,
    'firstteam', { offer, expires: state.world.week + 4, expiresYear: state.world.year }, `Direção Desportiva · ${CLUBS[parent].name}`);
}

function maybeFirstTeamCall(state) {
  const p = state.player;
  const parent = B_PARENT[p.contract.clubId];
  if (!parent || p.injury) return;
  // promoção direta por mérito na equipa B (verificada a cada 3 jornadas)
  const merit = bTeamMerit(p);
  if (merit && state.world.week % 3 === 0 && chance(0.7)) offerPromotion(state, parent, merit);
  if (state.firstTeamCall) return;
  const f = form(p);
  if (p.recentRatings.length < 3 || f < 6.8 || ovr(p) < clubRating(state, parent) - 16) return;
  if (!chance(clamp(0.25 + (f - 6.8) * 0.5, 0.15, 0.75))) return;
  state.firstTeamCall = parent;
  inbox(state, 'Chamado à equipa principal!', `As tuas exibições na equipa B não passaram despercebidas. Esta semana vais treinar e **jogar pela equipa principal do ${CLUBS[parent].name}**. Se continuares assim, pode ser para ficar.`,
    'info', null, `Treinador · ${CLUBS[parent].name}`);
}

export function firstTeamFixture(state) {
  const parent = state.firstTeamCall;
  if (!parent || B_PARENT[state.player.contract.clubId] !== parent) { state.firstTeamCall = null; return null; }
  const lf = findFixture(state.world, parent, state.world.week);
  if (!lf) { state.firstTeamCall = null; return null; }
  return { ...lf, compId: lf.leagueId, teamId: parent, kind: 'league', callup: true, roundName: `Jornada ${state.world.week + 1} · equipa principal` };
}

function afterFirstTeamGame(state, match) {
  const p = state.player;
  state.firstTeamCall = null;
  p.firstTeam = p.firstTeam || { games: 0, ratings: [] };
  if (match.rating !== null) { p.firstTeam.games++; p.firstTeam.ratings.push(match.rating); }
  const last = p.firstTeam.ratings.slice(-3);
  if (last.length >= 3 && avg(last) >= 6.8) offerPromotion(state, match.clubId, `${p.firstTeam.games} jogos pela equipa principal com nota média ${avg(last).toFixed(1).replace('.', ',')} nos últimos 3`);
}

export function acceptFirstTeam(state, msg) {
  acceptOffer(state, msg.data.offer);
  state.player.firstTeam = null;
  msg.resolved = true;
  msg.answer = 'Promoção aceite: és jogador da equipa principal!';
}

// ---------- Manipulação de resultados ----------
function maybeFixingApproach(state) {
  const p = state.player;
  if (p.injury || state.fixing || state.inbox.some((m) => m.kind === 'event' && !m.resolved)) return;
  const lg = leagueById(playerLeague(state));
  const pChance = 0.012 + (lg.tier >= 3 ? 0.015 : 0) + (p.money < 5000 ? 0.01 : 0);
  if (!chance(pChance)) return;
  const amount = Math.max(3000, Math.round((p.contract.wage * randInt(4, 10)) / 500) * 500);
  inbox(state, EVENTS.fixing.title,
    `Depois do treino, um homem de óculos escuros aproxima-se no parque de estacionamento: "Sei que és esperto. **${money(amount)}** em dinheiro vivo se a tua equipa perder o próximo jogo. Ninguém fica a saber."`,
    'event', { ev: 'fixing', amount });
}

function resolveFixing(state, match) {
  const p = state.player;
  const fx = state.fixing;
  state.fixing = null;
  if (!chance(0.05 + Math.random() * 0.15)) return; // 5-20% de ser apanhado
  p.suspended = 12;
  p.reputation = clamp(p.reputation - 20, 0, 100);
  p.fans = clamp(p.fans - 25, 0, 100);
  p.coachRelation = clamp(p.coachRelation - 30, 0, 100);
  p.money -= fx.amount * 2;
  p.sponsors = [];
  inbox(state, '⚖️ Apanhado: suspensão por manipulação',
    `A investigação provou que aceitaste dinheiro para facilitar contra o ${getTeam(match.oppId)?.name || 'adversário'}. Castigo: **12 jogos de suspensão**, multa de **${money(fx.amount * 2)}** e todos os patrocinadores rescindiram.`,
    'info', null, 'Federação · Comissão Disciplinar');
  addNews(state, 'jogador', `Escândalo: ${p.name} suspenso por manipulação de resultados`, `O jogador foi apanhado a aceitar dinheiro para perder um jogo. **12 jogos de castigo** e patrocinadores em fuga.`);
}

// Depois de cada jogo (liga, taça, Europa ou seleção)
export function afterGame(state, match) {
  const p = state.player;
  if (match.fx.callup) afterFirstTeamGame(state, match);
  if (match.fixed) resolveFixing(state, match);
  const repDelta = updateReputation(state, match);
  if (match.injury && match.injury.weeks > 0) {
    state.injuredThisWeek = true;
    inbox(state, match.injury.serious ? '🚑 Lesão grave' : '🚑 Lesão', `Os exames confirmam: **${match.injury.name}**. Tempo previsto de paragem: **${match.injury.weeks} semana(s)**.${match.injury.serious ? ' É uma lesão séria — muitas sessões de Recuperação e um bom fisioterapeuta ajudam a voltar mais cedo.' : ' Faz sessões de Recuperação para tentar voltar mais cedo.'}`, 'info', null, 'Departamento Médico');
  } else if (match.injury) {
    inbox(state, 'Pancada sem gravidade', `Saíste do jogo com **${match.injury.name.toLowerCase()}**, mas os exames não mostram nada grave. Podes jogar normalmente.`, 'info', null, 'Departamento Médico');
  }
  if (match.fx.kind === 'league') state.weekLeague = { h: match.fx.h, a: match.fx.a };
  derbyHero(state, match);
  trackMilestones(state, match);
  if (match.fx.kind === 'league' && match.rating !== null) checkLeagueRecords(state, match.fx.leagueId);
  if (!match.national && match.rating !== null) {
    if (match.stats.red) addTrait(p, 'reds');
    if (match.stats.goals && gameImportance(match.fx) >= 2.5) addTrait(p, 'bigGoals', match.stats.goals);
  }
  countInterviewGame(state, match);
  checkAchievements(state, match, ovr(p));
  state.lastMatch = summarizeMatch(match, { repDelta });
  state.lastGameRef = match;
  // pequeno descanso entre jogos da mesma semana
  p.energy = clamp(p.energy + 8, 0, 100);
  return repDelta;
}

// Decisivo num dérbi ganho: mensagem de parabéns do treinador ou do presidente (+reputação)
function derbyHero(state, match) {
  const p = state.player;
  if (match.national || match.rating === null || !isDerby(match.fx.h, match.fx.a)) return;
  if (match.score.us <= match.score.them) return;
  const decisive = match.rating >= 7.5 || match.stats.goals + match.stats.assists >= 1;
  if (!decisive) return;
  const club = CLUBS[p.contract.clubId];
  const opp = getTeam(match.fx.opp || match.oppId)?.name || 'rival';
  const fromPresident = chance(0.5);
  const what = match.stats.goals ? `${match.stats.goals > 1 ? `os teus ${match.stats.goals} golos` : 'o teu golo'}` : match.stats.assists ? 'a tua assistência' : 'a tua exibição';
  inbox(state, fromPresident ? '🔥 Parabéns do Presidente' : '🔥 O mister quer agradecer-te',
    fromPresident
      ? `Em nome de toda a família do **${club.name}**: obrigado! Ganhar o dérbi ao ${opp} é o que os nossos sócios mais querem, e ${what} fez a diferença. Esta cidade não vai esquecer.`
      : `Só queria dizer-te pessoalmente: ${what} no dérbi contra o ${opp} foi decisivo. É destes jogadores que preciso nos jogos grandes. Continua assim.`,
    'info', null, fromPresident ? `Presidente · ${club.name}` : `Treinador · ${club.name}`);
  p.reputation = clamp(p.reputation + 2, 0, 100);
  p.fans = clamp(p.fans + 5, 0, 100);
  p.coachRelation = clamp(p.coachRelation + 3, 0, 100);
  addNews(state, 'rivalidade', `${p.name}, o herói do dérbi`, `Os adeptos do **${club.name}** não falam de outra coisa: ${p.name} foi decisivo na vitória sobre o ${opp}.`);
}

// ---------- Recordes das ligas (ocultos até serem batidos) ----------
export function leagueRecord(world, lid) {
  if (!world.leagueRecords) world.leagueRecords = {};
  if (!world.leagueRecords[lid]) world.leagueRecords[lid] = { ...(LEAGUE_RECORDS[lid] || { goals: 30, assists: 15 }) };
  return world.leagueRecords[lid];
}

function checkLeagueRecords(state, lid) {
  const p = state.player;
  const world = state.world;
  const me = world.cstats?.[lid]?.players?.me;
  if (!me) return;
  const rec = leagueRecord(world, lid);
  const name = leagueById(lid)?.name || lid;
  p.recordFlags = p.recordFlags || {};
  for (const [key, val, label, unit] of [['goals', me.g, 'melhor marcador', 'golos'], ['assists', me.a, 'mais assistências', 'assistências']]) {
    const flag = `${world.year}:${lid}:${key}`;
    if (val > rec[key] && !p.recordFlags[flag]) {
      p.recordFlags[flag] = true;
      p.reputation = clamp(p.reputation + 3, 0, 100);
      p.fans = clamp(p.fans + 4, 0, 100);
      celebrate(state, { kicker: '📜 Recorde batido!', title: `Parabéns, bateste o recorde de ${label} numa temporada na ${name}!`, sub: `${val} ${unit} — o recorde anterior era de ${rec[key]}.`, icon: '📜' });
      addNews(state, 'jogador', `Histórico! ${p.name} bate o recorde da ${name}`, `**${val} ${unit}** numa só época: ninguém tinha feito melhor na ${name}. O recorde anterior era de ${rec[key]}.`);
      (p.milestones = p.milestones || []).push({ year: world.year, text: `Recorde de ${unit} numa época na ${name} (${val})` });
    }
  }
}

// Fim de época: se o jogador bateu algum recorde, passa a ser ele o recordista (para bater de novo)
function updateLeagueRecords(state) {
  const world = state.world;
  for (const [lid, c] of Object.entries(world.cstats || {})) {
    const me = c.players?.me;
    if (!me || !LEAGUE_RECORDS[lid]) continue;
    const rec = leagueRecord(world, lid);
    rec.goals = Math.max(rec.goals, me.g || 0);
    rec.assists = Math.max(rec.assists, me.a || 0);
  }
}

// ---------- Capitania ----------
// Bom jogador + boa relação com o treinador e os adeptos + tempo de casa = braçadeira.
function gamesAtClub(p) {
  return (p.history || []).filter((x) => x.clubId === p.contract.clubId).reduce((s, x) => s + (x.apps || 0), 0) + (p.season?.apps || 0);
}

export function captainStatus(state) {
  const p = state.player;
  const rating = clubRating(state, p.contract.clubId);
  return {
    level: ovr(p) >= rating - 3, coach: p.coachRelation >= 70, fans: p.fans >= 65, games: gamesAtClub(p) >= 20, age: p.age >= 21,
    role: ['titular', 'estrela'].includes(p.contract.role), b: !!B_PARENT[p.contract.clubId],
  };
}

function checkCaptaincy(state) {
  const p = state.player;
  const c = captainStatus(state);
  const club = CLUBS[p.contract.clubId];
  if (!p.captain) {
    if (c.level && c.coach && c.fans && c.games && c.age && c.role && chance(0.5)) {
      p.captain = p.contract.clubId;
      p.reputation = clamp(p.reputation + 3, 0, 100);
      p.fans = clamp(p.fans + 3, 0, 100);
      inbox(state, '©️ És o novo capitão!', `Reuni-me com o plantel e a direção e a decisão foi unânime: a partir de hoje, **és o capitão do ${club.name}**. A braçadeira é tua.\n\nComo capitão vais dar mais entrevistas e ter mais visibilidade — o que disseres conta a dobrar.`, 'info', null, `Treinador · ${club.name}`);
      addNews(state, 'jogador', `${p.name} é o novo capitão do ${club.name}`, `O treinador entregou a braçadeira a **${p.name}**. Os adeptos aplaudem a escolha.`);
    }
  } else if (p.coachRelation < 45 || p.fans < 40 || !c.role) {
    p.captain = null;
    p.reputation = clamp(p.reputation - 1, 0, 100);
    inbox(state, 'Perdeste a braçadeira', `Decidi entregar a braçadeira a outro jogador. ${p.coachRelation < 45 ? 'A nossa relação não está no melhor momento.' : p.fans < 40 ? 'Os adeptos estão de costas voltadas contigo.' : 'Não estás a ser titular indiscutível.'} Mostra-me que a mereces de volta.`, 'info', null, `Treinador · ${club.name}`);
  }
}

// Compatível com o fluxo antigo (um jogo por semana)
export function afterMatch(state, match) {
  afterGame(state, match);
  endWeek(state);
}

// Fim da semana: resto da jornada, finanças, eventos, janelas, avançar
export function endWeek(state) {
  const p = state.player;
  const world = state.world;
  const match = state.lastGameRef || { rating: null, stats: { goals: 0 }, oppId: null, round: world.week };
  const summary = { repDelta: state.lastMatch?.repDelta || 0 };
  simulateRound(world, world.week, state.weekLeague || null);
  simulateCompsWeek(world, world.week);
  state.weekLeague = null;
  syncBootBoost(p, brandCat); // contrato de chuteiras terminou/rescindido: o bónus sai
  checkAchievements(state, null, ovr(p));
  state.lastGameRef = null;

  // finanças
  const agent = agentOf(p);
  const wage = p.contract.wage;
  const sponsorGross = sponsorWeekly(state);
  const commission = (wage + sponsorGross) * agent.commission;
  const upkeep = weeklyUpkeep(p);
  const net = wage + sponsorGross - commission - upkeep;
  p.money += net;
  p.careerEarnings += wage + sponsorGross - commission;
  Object.assign(summary, { wage, sponsorGross, commission, upkeep, net });

  // lesões
  if (p.injury && !state.injuredThisWeek) {
    p.injury.weeks--;
    if (p.injury.weeks <= 0) { inbox(state, 'Recuperado!', `Boas notícias: estás **totalmente recuperado** (${p.injury.name}) e podes voltar a treinar normalmente.`, 'info', null, 'Departamento Médico'); p.injury = null; }
  }
  state.injuredThisWeek = false;

  // domingo de folga
  p.energy = clamp(p.energy + 15 + effects(p).recovery, 0, 100);

  const w = world.week;
  if (w % 6 === 5 && !p.injury) coachReview(state);
  maybeEvent(state, match);
  if (w % 4 === 3) { maybeSponsorOffer(state); checkSponsorReputation(state); }
  if (w % 3 === 1) maybeAgentApproach(state);
  if (w % 3 === 2 && !B_PARENT[p.contract.clubId]) checkCaptaincy(state);
  if (p.captain) addTrait(p, 'captainWeeks');
  dopingWeekly(state);
  maybeFirstTeamCall(state);
  maybeFixingApproach(state);

  // expiração de propostas de patrocínio
  for (const m of state.inbox) {
    if ((m.kind === 'sponsor' || m.kind === 'agent' || m.kind === 'firstteam') && !m.resolved && (m.data.expiresYear < world.year || m.data.expires <= w)) {
      m.resolved = true; m.answer = 'Proposta expirou.';
    }
  }

  world.week++;
  const rounds = seasonRounds(state);
  shopWeekly(state);
  debtWeekly(state);
  checkBankruptcy(state);
  weeklyNews(state, match, reachInfo(state));
  // entrevistas antes/depois dos jogos (1 a cada 5-10 jogos, mais nos jogos grandes)
  if (world.week < rounds) {
    const iv = maybeInterview(state);
    if (iv) inbox(state, iv.title, iv.body, 'event', iv.data, iv.from);
  }

  // janela de inverno
  const half = Math.floor(rounds / 2);
  if (world.week === half) {
    state.window = 'inverno';
    state.windowEnd = half + 2;
    state.offers = generateOffers(state, 'inverno');
    inbox(state, '❄️ Janela de inverno aberta',
      state.offers.length ? `A janela de inverno abriu e já tenho **${state.offers.length} proposta(s)** em cima da mesa. Vê os detalhes no separador Contrato & Agente — a janela fecha em **2 semanas**.` : 'A janela de inverno abriu, mas para já nenhum clube avançou. Continua a jogar bem: a janela fecha em **2 semanas**.', 'info', null, 'O teu agente');
    windowNews(state);
  }
  if (state.window === 'inverno' && world.week >= state.windowEnd) {
    state.window = null; state.offers = [];
    inbox(state, 'Janela de inverno fechada', 'O mercado de transferências **fechou até ao verão**.', 'info', null, 'O teu agente');
  }

  if (state.lastMatch) Object.assign(state.lastMatch, summary);
  if (world.week >= rounds) {
    endSeason(state);
  } else {
    state.phase = 'week';
  }
}

function summarizeMatch(match, summary) {
  return {
    compId: match.compId, roundName: match.roundName, pens: match.pens || null,
    clubId: match.clubId, oppId: match.oppId, home: match.home, score: { ...match.score },
    rating: match.rating, minutes: match.minutesPlayed, status: match.lineup.status,
    stats: { ...match.stats }, result: match.result, ...summary,
  };
}

// ---------- Fim de época ----------

export function endSeason(state) {
  const p = state.player;
  const world = state.world;
  finishRemainingRounds(world);
  finishComps(world);
  const lid = playerLeague(state);
  const league = leagueById(lid);
  const table = standings(world.leagues[lid]);
  const pos = table.findIndex((r) => r.id === p.contract.clubId) + 1;
  const s = p.season;
  const avgR = s.ratings.length ? avg(s.ratings) : 0;
  const report = { year: world.year, clubId: p.contract.clubId, leagueId: lid, position: pos, awards: [], trophies: [], notes: [] };

  if (pos === 1) {
    const t = `Campeão ${league.name} ${seasonLabel(world.year)}`;
    p.trophies.push({ name: `${league.name}`, year: world.year, clubId: p.contract.clubId, kind: 'league', compId: lid });
    report.trophies.push(t);
    celebrate(state, { title: `Campeão da ${league.name}!`, sub: `${CLUBS[p.contract.clubId].name} · ${seasonLabel(world.year)}`, icon: '🏆' });
    p.reputation = clamp(p.reputation + 3, 0, 100);
  }
  if (s.apps >= 20 && avgR >= 7.5) {
    p.awards.push({ name: `Melhor jogador da ${league.name}`, year: world.year });
    report.awards.push(`Melhor jogador da ${league.name}`);
    p.reputation = clamp(p.reputation + 5, 0, 100);
  }
  const topScorerLine = randInt(16, 26);
  if (s.goals >= topScorerLine) {
    p.awards.push({ name: `Melhor marcador da ${league.name} (${s.goals} golos)`, year: world.year });
    report.awards.push(`Melhor marcador (${s.goals} golos)`);
    p.reputation = clamp(p.reputation + 3, 0, 100);
  }
  if (p.age <= 21 && s.apps >= 20 && avgR >= 7.1) {
    p.awards.push({ name: `Jovem do ano da ${league.name}`, year: world.year });
    report.awards.push('Jovem do ano');
  }
  // taças e competições europeias ganhas pelo clube
  for (const c of Object.values(world.comps || {})) {
    if (c.national || !c.champion) continue;
    // notícia só para competições continentais, do teu país ou em que o teu clube jogou
    const cupLeague = CUP_DEFS.find((d) => d.id === c.id || d.id === c.id.replace('sup_', 'cup_'))?.leagues?.[0];
    const relevant = c.type === 'euro' || (c.teams || []).includes(p.contract.clubId) || (cupLeague && leagueById(cupLeague)?.country === league.country);
    if (relevant) addNews(state, 'resultado', `${getTeam(c.champion).name} vence a ${c.name}`, `O **${getTeam(c.champion).name}** conquistou a **${c.name}** ${seasonLabel(world.year)}.`);
    if (c.champion === p.contract.clubId && p.season.apps > 0) {
      p.trophies.push({ name: c.name, year: world.year, clubId: p.contract.clubId, compId: c.id, kind: c.type === 'euro' ? 'continental' : c.id.startsWith('sup_') ? 'super' : 'cup' });
      report.trophies.push(`Vencedor da ${c.name}`);
      celebrate(state, { title: `Vencedor da ${c.name}!`, sub: `${CLUBS[p.contract.clubId].name} · ${seasonLabel(world.year)}`, icon: c.type === 'euro' ? '⭐' : '🏆' });
      p.reputation = clamp(p.reputation + (c.type === 'euro' ? 5 : 2), 0, 100);
    }
  }
  // prémios mundiais (Bola d'Ouro, Jovem d'Ouro, Chuteira d'Ouro, Garçom d'Ouro, Mega Bola d'Ouro)
  report.awards.push(...computeSeasonAwards(state, ovr(p), p.age));

  p.lastSeasonAvg = avgR || null;
  const bParent = B_PARENT[p.contract.clubId];
  const bMerit = bParent ? bTeamMerit(p) : null;
  closeSeasonEntry(state, false);

  // patrocínios anuais e expirados
  const agent = agentOf(p);
  for (const sp of p.sponsors) {
    if (sp.plan === 'anual') { const net = sp.annual * (1 - agent.commission); p.money += net; p.careerEarnings += net; report.notes.push(`Pagamento anual de patrocínio: ${money(net)}`); }
    sp.weeksPaid = 0;
  }
  const expired = p.sponsors.filter((sp) => sp.endYear <= world.year);
  for (const sp of expired) report.notes.push(`Terminou o patrocínio da ${BRANDS.find((b) => b.id === sp.brandId).name}.`);
  p.sponsors = p.sponsors.filter((sp) => sp.endYear > world.year);
  syncBootBoost(p, brandCat);

  seasonEndNews(state);
  updateLeagueRecords(state);
  const changes = endSeasonWorld(world); // world.year++ e nova época
  const myClub = p.contract.clubId;
  if (changes.relegated.includes(myClub)) report.notes.push(`O ${CLUBS[myClub].name} desceu de divisão.`);
  if (changes.promoted.includes(myClub)) report.notes.push(`O ${CLUBS[myClub].name} subiu de divisão!`);

  // torneio de seleções no verão (Europeu de 4 em 4 anos, senão Final Four da Liga das Seleções)
  const summer = createSummer(world, world.year - 1);
  world.comps[summer.id] = summer;
  // Mundial de Clubes (2029, 2033...): depois do torneio de seleções
  if (isClubWcYear(world.year)) {
    const cwc = createClubWorldCup(world, world.year);
    world.comps[cwc.id] = cwc;
    if (cwc.teams.includes(myClub)) {
      inbox(state, `🌐 Vamos ao ${cwc.name}!`, `O **${CLUBS[myClub].name}** está entre os 32 clubes do **${cwc.name}**. Os jogos são no verão: joga-os no separador Semana antes de começar a nova época.`, 'info', null, `Direção · ${CLUBS[myClub].name}`);
    }
    addNews(state, 'resultado', `${cwc.name}: os 32 clubes`, `O **${cwc.name}** junta os campeões de todos os continentes. Clubes europeus: ${cwc.teams.filter((id) => EU_TOP.includes(world.clubLeague[id])).map((id) => `**${getTeam(id).name}**`).join(', ')}.`);
  }
  const nat = nationOf(state);
  state.summerCalled = summer.teams.includes(nat) && calledUp(state, ovr(p), 1);
  if (summer.worldCup) {
    // Mundial: intro especial + previsões da imprensa em pop-up (e nas notícias)
    const pv = worldCupPreview(state, summer);
    worldCupNews(state, pv);
    (state.celebrations = state.celebrations || []).push({ type: 'wcintro', year: summer.year, called: state.summerCalled, qualified: summer.teams.includes(nat), nat }, { type: 'wcpreview', ...pv });
  }
  if (state.summerCalled) {
    inbox(state, `Convocado para o ${summer.name}!`, `Vais representar a **${getTeam(nat).name}** no **${summer.name}**. Os jogos são no verão, antes da nova época: joga-os no separador Semana.`, 'info', null, `Federação · ${getTeam(nat).name}`);
  } else if (!summer.worldCup) {
    finishSummer(world, true);
    if (summer.champion) addNews(state, 'resultado', `${getTeam(summer.champion).name} vence o ${summer.name}`, `A **${getTeam(summer.champion).name}** conquistou o **${summer.name}**.`);
  }
  // (o Mundial fica "a decorrer" durante o defeso — tema dourado — e termina quando começa a nova época)

  const aging = ageSeason(p);
  if (Object.keys(aging).length) report.notes.push('A idade começa a pesar: perdeste alguns pontos físicos.');
  p.coachRelation = Math.round(p.coachRelation + (55 - p.coachRelation) * (p.perks?.lider ? 0.12 : 0.3)); // perk Líder: a relação desce menos no defeso
  p.recentRatings = p.recentRatings.slice(-3);
  p.injury = p.injury && p.injury.weeks > 4 ? { ...p.injury, weeks: p.injury.weeks - 4 } : null;
  p.energy = 100;
  if ((p.suspended || 0) <= 1) p.suspended = 0;

  // contrato
  const expiredContract = p.contract.endYear < world.year;
  state.offers = generateOffers(state, 'verao');
  if (bMerit) {
    const promo = makeOffer(state, bParent, { years: 3, free: true });
    promo.fee = 0; promo.promotion = true;
    state.offers = [promo, ...state.offers.filter((o) => o.clubId !== bParent)];
    report.notes.push(`O ${CLUBS[bParent].name} quer promover-te à equipa principal (${bMerit}).`);
  }
  const rating = clubRating(state, myClub);
  const clubWants = (ovr(p) >= rating - 8 || avgR >= 6.8) && !(p.blacklist || []).includes(myClub);
  if ((expiredContract || p.contract.endYear === world.year) && clubWants && p.age < 38) {
    const ren = makeOffer(state, myClub, { renewal: true, free: true, years: p.age >= 31 ? randInt(1, 2) : randInt(2, 4) });
    ren.fee = 0;
    state.offers.unshift(ren);
  }
  if (expiredContract) report.notes.push('O teu contrato terminou: és agente livre. Escolhe um novo clube.');

  // pré-eliminatórias europeias/sul-americanas do teu clube (jogadas no verão)
  for (const c of Object.values(world.comps || {})) {
    for (const q of c.qualifying || []) {
      for (const r of q.rounds) {
        const t = r.ties.find((x) => x.h === myClub || x.a === myClub);
        if (t) report.notes.push(`${c.name} (${q.name}, ${r.name}): ${t.winner === myClub ? 'apurados' : 'eliminados'} frente ao ${getTeam(t.h === myClub ? t.a : t.h)?.name} (${t.h === myClub ? `${t.gh}-${t.ga}` : `${t.ga}-${t.gh}`} no agregado).`);
      }
    }
  }
  checkAchievements(state, null, ovr(p));
  state.window = 'verao';
  state.phase = 'offseason';
  state.seasonReport = report;
  inbox(state, `Fim da época ${seasonLabel(world.year - 1)}`,
    `A época terminou com o ${CLUBS[p.contract.clubId].name} em **${pos}.º lugar** na ${league.name}. ${report.trophies.concat(report.awards).map((t) => `**${t}**`).join(' · ')}\n\nO mercado de verão está aberto.`, 'info', null, league.name);
  windowNews(state);
}

// Prisão: o mundo avança sem o jogador. No fim, fica livre para assinar por outro clube.
export function servePrison(state) {
  const p = state.player;
  const world = state.world;
  while (p.prison && p.prison.weeks > 0 && world.week < seasonRounds(state)) {
    simulateRound(world, world.week, null);
    simulateCompsWeek(world, world.week);
    world.week++;
    p.prison.weeks--;
  }
  const served = p.prison ? p.prison.total - p.prison.weeks : 0;
  p.prison = null;
  p.energy = 100;
  p.injury = null;
  p.suspended = 0;
  p.recentRatings = [];
  state.weekQueue = [];
  state.firstTeamCall = null;
  inbox(state, '🔓 Saíste em liberdade', `Cumpriste ${served} semana(s) de pena. Estás sem clube: escolhe uma das propostas para recomeçar.`, 'info', null, 'O teu agente');
  if (world.week >= seasonRounds(state)) { endSeason(state); return; }
  state.phase = 'freeagent';
  state.offers = generateOffers(state, 'livre');
}

export function canStartSeason(state) {
  const p = state.player;
  return p.contract && p.contract.endYear >= state.world.year;
}

// Depois de um jogo de verão: simula o resto dessa ronda e avança; quando acaba, guarda o troféu
export function afterSummerGame(state) {
  const world = state.world;
  const comp = summerComp(world);
  advanceSummer(world);
  if (comp && comp.done && comp.champion) {
    addNews(state, 'resultado', `${getTeam(comp.champion).name} vence o ${comp.name}`, `A **${getTeam(comp.champion).name}** conquistou o **${comp.name}**.`);
    if (comp.clubWorldCup && comp.champion === state.player.contract?.clubId) {
      state.player.trophies.push({ name: comp.name, year: world.year, clubId: comp.champion, compId: comp.id, kind: 'continental' });
      celebrate(state, { title: `Campeão do Mundo de Clubes!`, sub: getTeam(comp.champion).name, icon: '🌐' });
      state.player.reputation = clamp(state.player.reputation + 5, 0, 100);
      inbox(state, `🌐 Campeões do mundo!`, `O **${getTeam(comp.champion).name}** venceu o **${comp.name}**. És campeão do mundo de clubes!`, 'info', null, 'Direção');
    }
    if (comp.champion === nationOf(state)) {
      state.player.trophies.push({ name: comp.name, year: world.year, clubId: comp.champion, compId: comp.id, kind: 'national' });
      celebrate(state, { title: `Campeão: ${comp.name}!`, sub: `Seleção de ${getTeam(comp.champion).name}`, icon: '🏆' });
      state.player.reputation = clamp(state.player.reputation + 6, 0, 100);
      inbox(state, `🏆 Campeão: ${comp.name}!`, `A **${getTeam(comp.champion).name}** é campeã e tu fizeste parte da história.`, 'info', null, 'Federação');
    }
  }
}

export function startNewSeason(state) {
  const pending = Object.values(state.world.comps || {}).filter((c) => c.summer && !c.done);
  if (pending.length) {
    finishSummer(state.world);
    for (const sc of pending) if (sc.champion) addNews(state, 'resultado', `${getTeam(sc.champion).name} vence o ${sc.name}`, `${sc.clubWorldCup ? 'O' : 'A'} **${getTeam(sc.champion).name}** conquistou o **${sc.name}**.`);
  }
  state.summerCalled = false;
  state.window = null;
  state.offers = [];
  state.phase = 'week';
  state.seasonReport = null;
  refreshShop(state);
  inbox(state, `Nova época ${seasonLabel(state.world.year)}`, `Começa a época **${seasonLabel(state.world.year)}** no ${CLUBS[state.player.contract.clubId].name}. A pré-época acabou — agora é a doer. Boa sorte!`, 'info', null, `Direção Desportiva · ${CLUBS[state.player.contract.clubId].name}`);
}

export function retire(state) {
  const p = state.player;
  // a época em curso também entra no resumo
  if (p.season?.apps > 0 && state.phase !== 'offseason') closeSeasonEntry(state, true);
  p.retired = true;
  p.retiredYear = state.world.year;
  state.phase = 'retired';
}

// Marcos da carreira (para o resumo final) e "vítima favorita" (adversário a quem marcou mais golos)
function trackMilestones(state, match) {
  const p = state.player;
  const year = state.world.year;
  const add = (text) => (p.milestones = p.milestones || []).push({ year, text });
  const g = match.stats.goals || 0;
  if (g > 0 && match.oppId) { p.goalsVs = p.goalsVs || {}; p.goalsVs[match.oppId] = (p.goalsVs[match.oppId] || 0) + g; }
  if (match.national) {
    if (p.caps === 1) add(`Estreia pela seleção (${getTeam(match.clubId)?.name || ''})`);
    return;
  }
  const total = (p.history || []).reduce((s, x) => s + (x.goals || 0), 0) + (p.season?.goals || 0);
  if (g > 0 && total === g) add(`Primeiro golo como profissional, frente ao ${getTeam(match.oppId)?.name || 'adversário'}`);
  if (g >= 3) add(`Hat-trick${g > 3 ? ` (${g} golos)` : ''} frente ao ${getTeam(match.oppId)?.name || 'adversário'}`);
  for (const mark of [50, 100, 200, 300, 400, 500, 700, 1000]) if (total >= mark && total - g < mark) add(`${mark}.º golo da carreira`);
}

export function fireAgent(state) {
  const p = state.player;
  p.agentId = 'none';
  p.agentDeal = null;
}

// ---------- Agentes vêm ter contigo ----------
// Quando a tua reputação está perto do mínimo de um agente melhor que o atual, ele pode fazer-te uma proposta.
function maybeAgentApproach(state) {
  const p = state.player;
  const cur = agentOf(p);
  if (state.inbox.some((m) => m.kind === 'agent' && !m.resolved)) return;
  p.agentContacts = p.agentContacts || {};
  p.agentWatch = p.agentWatch || {};
  const candidates = AGENTS.filter((a) => a.level > cur.level && p.reputation >= a.minRep - 5 && p.agentContacts[a.id] !== state.world.year);
  if (!candidates.length) return;
  const a = candidates.sort((x, y) => y.level - x.level)[0];
  // os agentes não se apresentam logo: primeiro há só o rumor de que alguém está atento
  if (!p.agentWatch[a.id]) {
    if (!chance(0.5)) return;
    p.agentWatch[a.id] = state.world.week + state.world.year * 100;
    inbox(state, '👀 Um agente está de olho em ti', `Ouvi dizer que **um agente** tem andado a ver os teus jogos e a fazer perguntas sobre ti. Não sei quem é, mas se continuares assim é provável que te contacte em breve com uma proposta de representação.`, 'info', null, 'Rumores do mercado');
    return;
  }
  if (!chance(0.3)) return;
  p.agentContacts[a.id] = state.world.year;
  const commission = clamp(a.commission + randInt(-1, 1) / 100, 0.02, 0.25);
  const years = randInt(2, 4);
  inbox(state, `Proposta de representação: ${a.name}`,
    `Tenho acompanhado a tua carreira e acho que posso levar-te mais longe. ${a.desc}\n\nProponho representar-te durante **${years} épocas** com uma comissão de **${Math.round(commission * 100)}%** sobre o salário e os patrocínios. Com a minha rede, contas com **mais propostas**, salários **+${Math.round((a.wageMult - 1) * 100)}%** e acesso a clubes de outro nível.${cur.level > 0 ? `\n\nSe aceitares, a tua relação com ${cur.name} termina.` : ''}`,
    'agent', { agentId: a.id, commission, years, expires: state.world.week + 4, expiresYear: state.world.year }, a.name);
}

export function acceptAgent(state, msg) {
  const p = state.player;
  p.agentId = msg.data.agentId;
  p.agentDeal = { commission: msg.data.commission, until: state.world.year + msg.data.years - 1 };
  msg.resolved = true;
  msg.answer = 'Proposta aceite. Tens um novo agente.';
}

export function requestTransfer(state) {
  const p = state.player;
  if (p.transferRequest) return;
  p.transferRequest = true;
  p.coachRelation = clamp(p.coachRelation - 10, 0, 100);
  p.fans = clamp(p.fans - 4, 0, 100);
}
