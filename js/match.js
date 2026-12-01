// Motor de jogo: convocatória, momentos decisivos, resolução, nota final.
import { POSITIONS, ROLES, TEAMMATE_NAMES } from './data/content.js';
import { getTeam } from './data/nations.js';
import { expectedGoals, findFixture, recordResult } from './season.js';
import { overall, effects, matchXp, injure, careerPhase } from './player.js';
import { clamp, rand, randInt, chance, pick, gauss, poisson, weightedPick, avg } from './utils.js';
import { pickScorer } from './squads.js';
import { recordGame, goalsFromLog } from './stats.js';
import { teamRating as teamRatingOf, recordFixture } from './comps.js';

// Nome de um jogador do plantel (para o relato e para os melhores marcadores)
const nameFor = (world, clubId) => pickScorer(world, clubId)?.name || pick(TEAMMATE_NAMES);

export const GOAL_W = 7.32;
export const GOAL_H = 2.44;

// [ALTERADO] Quão defensivo é o jogo de cada posição.
// mult  = multiplicador dos momentos defensivos (defesa/corte) em todos os momentos.
// boost = peso defensivo extra nos momentos que não são de finalização.
// Defesas: maioritariamente defensivos. Atacantes: muito poucos. Para ajustar, mexe só aqui.
const DEF_BIAS = {
  DC: { mult: 1, boost: 6 },
  LAT: { mult: 1, boost: 4 },
  MC: { mult: 0.6, boost: 2 },
  MO: { mult: 0.1, boost: 0.4 },
  EXT: { mult: 0.1, boost: 0.4 },
  PL: { mult: 0.08, boost: 0.3 },
};
const biasOf = (pos) => DEF_BIAS[pos] || { mult: 0.6, boost: 2 };

// Momentos extra por posição (ver createMatch). 'longe' = remate de fora da área (muito mais difícil).
const EXTRA_MIX = {
  PL: { longe: 12, remate: 24, cabeca: 22, desmarcacao: 20, drible: 20, passe: 2 },
  EXT: { longe: 9, cruzamento: 32, drible: 30, desmarcacao: 12, remate: 6, passe: 10, defesa: 1 },
  MO: { passe: 52, longe: 11, drible: 22, desmarcacao: 8, remate: 3, defesa: 4 },
  MC: { passe: 60, defesa: 24, longe: 9, drible: 7 },
  LAT: { defesa: 52, passe: 24, corte: 10, cruzamento: 12 },
  DC: { defesa: 58, passe: 26, corte: 14, cabeca: 2 },
};

export function effectiveOvr(p) {
  // boost: confiança (ou pressão) ganha numa entrevista antes do jogo
  return overall(p.attrs, p.position) * (0.8 + 0.2 * (p.energy / 100)) + (p.boost?.v || 0) + ((p.doping?.weeks || 0) > 0 ? 3 : 0);
}

export function form(p) {
  const last = p.recentRatings.slice(-5);
  return last.length ? avg(last) : 6.5;
}

export function startChance(p, energy) {
  if (p.trialGames > 0) return 1;
  const role = ROLES[p.contract.role];
  const formMod = clamp(1 + (form(p) - 6.5) * 0.15, 0.7, 1.3);
  const energyMod = energy < 40 ? 0.45 : energy < 55 ? 0.8 : 1;
  const relMod = 1 + (p.coachRelation - 50) / 200;
  return clamp(role.start * formMod * energyMod * relMod, 0, 0.99);
}

// Decide se o jogador é titular, entra do banco ou não joga.
function decideLineup(state, natRating = null) {
  const p = state.player;
  if (p.injury) return { status: 'lesionado', minIn: null, minOut: null };
  if (p.suspended && natRating === null) return { status: 'castigado', minIn: null, minOut: null };
  if (p.natSuspended && natRating !== null) return { status: 'castigado', minIn: null, minOut: null };
  const role = natRating !== null ? { bench: 0.6 } : ROLES[p.contract.role];
  const formMod = clamp(1 + (form(p) - 6.5) * 0.15, 0.7, 1.3);
  // na seleção, a titularidade depende do teu nível face ao da seleção
  const o = overall(p.attrs, p.position);
  const pStart = natRating !== null
    ? clamp((o >= natRating - 2 ? 0.85 : o >= natRating - 6 ? 0.55 : 0.2) * (p.energy < 45 ? 0.6 : 1), 0, 0.95)
    : startChance(p, p.energy);
  if (chance(pStart)) {
    // a resistência decide até quando aguentas: 50 -> sai por volta dos 60-75', 99 -> 90'
    const resAttr = p.attrs.res ?? 50;
    const base = 48 + resAttr * 0.42 - Math.max(0, 60 - p.energy) * 0.4;
    let minOut = clamp(Math.round(base + rand(-6, 6)), 55, 90);
    if (minOut >= 86) minOut = 90;
    return { status: 'titular', minIn: 0, minOut };
  }
  if (chance(role.bench * clamp(formMod, 0.8, 1.2))) {
    return { status: 'suplente', minIn: randInt(55, 80), minOut: 90 };
  }
  return { status: 'banco', minIn: null, minOut: null };
}

function momentTypes(p, diff) {
  const mix = { ...POSITIONS[p.position].moments };
  const bias = biasOf(p.position); // [ALTERADO]
  for (const k of Object.keys(mix)) {
    const def = k === 'defesa' || k === 'corte';
    if (def) mix[k] *= bias.mult; // [ALTERADO] atacantes quase sem momentos defensivos
    // [ALTERADO] contra equipas mais fortes só quem defende de facto vê mais lances defensivos
    if (diff > 0 && def && bias.mult >= 0.6) mix[k] *= 1 + diff / 10;
    if (diff < 0 && !def) mix[k] *= 1 + -diff / 12;
  }
  return mix;
}

// fixture (opcional): jogo de taça, Europa ou seleção. Sem fixture = jogo da liga desta jornada.
export function createMatch(state, fixture = null) {
  const { world, player: p } = state;
  let fx;
  if (!fixture) {
    const lf = findFixture(world, p.contract.clubId, world.week);
    if (!lf) return null;
    fx = { ...lf, compId: lf.leagueId, teamId: p.contract.clubId, kind: 'league', roundName: `Jornada ${world.week + 1}` };
  } else {
    const opp = fixture.h === fixture.teamId ? fixture.a : fixture.h;
    fx = { ...fixture, opp, home: fixture.h === fixture.teamId, leagueId: fixture.compId };
  }
  const teamId = fx.teamId;
  const national = !!fx.national;
  const teamRating = teamRatingOf(world, teamId);
  const oppRating = teamRatingOf(world, fx.opp);
  const lineup = decideLineup(state, national || fx.callup ? teamRating : null);
  const plays = lineup.minIn !== null;
  const minutes = plays ? lineup.minOut - lineup.minIn : 0;
  const diff = oppRating - teamRating;

  // nº de momentos: sempre entre 3 e 7 quando jogas. Mais contra equipas mais fortes e no auge da carreira;
  // em formação há menos extras. Quem entra do banco tem no máximo 4.
  const phase = careerPhase(p.age).f;
  let nMoments = 0;
  let scoring = 0; // quantos momentos podem ser de finalização (mantém os golos por época como antes)
  if (plays) {
    if (minutes >= 45) scoring = (chance(phase) ? 2 : 1) + (diff >= 3 && chance(phase) ? 1 : 0) + (diff >= 8 && chance(phase) ? 1 : 0) + (phase >= 1 && chance(0.15) ? 1 : 0);
    else scoring = 1 + (diff >= 8 ? 1 : 0);
    if (diff <= -8 && scoring > 1 && chance(0.4)) scoring--;
    nMoments = scoring + 1 + (chance(0.6) ? 1 : 0) + (diff >= 3 && chance(0.5) ? 1 : 0) + (chance(0.25) ? 1 : 0);
    if (minutes < 45) nMoments = Math.min(nMoments, 4);
    nMoments = clamp(nMoments, 3, 7);
  }
  const mix = momentTypes(p, diff);
  const bias = biasOf(p.position); // [ALTERADO]
  const moments = [];
  const usedMinutes = new Set();
  for (let i = 0; i < nMoments; i++) {
    let m;
    let tries = 0;
    do { m = randInt(lineup.minIn + 3, lineup.minOut - 2); tries++; } while ((usedMinutes.has(m) || usedMinutes.has(m - 1) || usedMinutes.has(m + 1)) && tries < 30);
    usedMinutes.add(m);
    // momentos extra (além das ocasiões principais): dependem da posição. Avançados continuam a ter lances de
    // golo, mas mais difíceis (remates de longe, cabeceamentos); defesas e laterais quase só defendem.
    const w = i < scoring ? mix : (EXTRA_MIX[p.position] || EXTRA_MIX.MC);
    // momentos extra = lances disputados (defesa em cima, ângulo apertado): mais difíceis de converter
    moments.push({ minute: m, type: weightedPick(w), done: false, hard: i >= scoring });
  }
  moments.sort((a, b) => a.minute - b.minute);

  // força da equipa com o contributo do jogador
  const eff = effectiveOvr(p);
  const teamAdj = teamRating + (plays ? (eff - teamRating) * 0.09 * (minutes / 90) : 0);
  // campo neutro (finais, torneios de seleções): sem vantagem de casa
  const xg = fx.neutral ? expectedGoals(teamAdj - 2, oppRating) : fx.home ? expectedGoals(teamAdj, oppRating) : expectedGoals(oppRating, teamAdj);
  const lUs = fx.home || fx.neutral ? xg.home : xg.away;
  let lThem = fx.home || fx.neutral ? xg.away : xg.home;
  // jogo "combinado": a equipa joga pior (e o jogador também)
  const fixed = !!(state.fixing && !national);
  if (fixed) { lThem *= 1.4; }
  const attackM = moments.filter((m) => ['remate', 'cabeca', 'drible', 'passe', 'cruzamento', 'desmarcacao'].includes(m.type)).length;
  const defM = moments.length - attackM;
  const usBg = poisson(Math.max(0.15, (fixed ? lUs * 0.6 : lUs) - 0.3 * attackM));
  const themBg = poisson(Math.max(0.1, lThem - 0.25 * defM));

  const events = [];
  const assistP = { MO: 0.1, EXT: 0.09, PL: 0.07, MC: 0.05, LAT: 0.05, DC: 0.02 }[p.position];
  for (let i = 0; i < usBg; i++) {
    const minute = randInt(1, 90);
    const onPitch = plays && minute > lineup.minIn && minute <= lineup.minOut;
    const assist = onPitch && chance(assistP * clamp(eff / teamRating, 0.6, 1.4));
    events.push({ minute, kind: 'goal', team: 'us', scorer: nameFor(world, teamId), assistByPlayer: assist });
  }
  for (let i = 0; i < themBg; i++) {
    events.push({ minute: randInt(1, 90), kind: 'goal', team: 'them', scorer: nameFor(world, fx.opp) });
  }

  return {
    lUs, lThem, round: world.week, fx, compId: fx.compId, national, fixed, knockout: !!fx.knockout, roundName: fx.roundName,
    clubId: teamId, oppId: fx.opp, home: fx.home,
    teamRating, oppRating, diff, lineup, minutes, moments, events,
    score: { us: 0, them: 0 }, feed: [], minute: 0, finished: false,
    stats: { goals: 0, assists: 0, shots: 0, shotsOn: 0, tackles: 0, keyPasses: 0, aerials: 0, yellow: 0, red: false, ratingDelta: fixed ? -1 : 0, mistakes: 0 },
  };
}

// ---------- Resolução de momentos ----------

const energyNoise = (p) => 1 + Math.max(0, 70 - p.energy) / 120;

// target: {x,y} em metros (x: 0..7.32 da esquerda, y: 0..2.44 do chão)
const GK_BASE = 0.55;
const shotAttr = (p, kind) => (kind === 'cabeca' ? p.attrs.cab * 0.8 + p.attrs.fis * 0.2 : p.attrs.rem);

// SPREAD_K compensa a mira truncada (o remate nunca sai do círculo) para a taxa de golo ficar como antes
export let SPREAD_K = 1.2;
export const setSpreadK = (k) => { SPREAD_K = k; };
export function shotSigma(state, match, kind) {
  const p = state.player;
  const attr = shotAttr(p, kind);
  const kindMult = { remate: 1, perto: 0.8, longe: 1.7, cabeca: 1.3, penalti: p.perks?.frieza ? 0.53 : 0.62 }[kind];
  // pressão: quanto mais fraco fores face ao adversário, mais difícil é acertar
  const pressure = clamp(1 + (match.oppRating - effectiveOvr(p)) / 35, 0.85, 1.8);
  // jovens têm menos frieza (círculo maior); no auge não há penalização
  const composure = 1 + (1 - careerPhase(p.age).f) * 1.5;
  return SPREAD_K * (0.12 + 1.26 * Math.pow(Math.max(0, 1 - attr / 100), 1.1)) * kindMult * pressure * energyNoise(p) * composure * (isHard(match) ? HARD_SIGMA : 1);
}

// Lance disputado: o momento atual é um dos "extra" (ver createMatch)
export const HARD_SIGMA = 1.7;
// GR mais difícil de bater para jogadores jovens (compensa o círculo limitado à altura da baliza)
export let YOUTH_GK = 1.1;
export let WEAK_REF = 80;
export let WEAK_K = 0.55;
export const setWeak = (ref, k) => { WEAK_REF = ref; WEAK_K = k; };
export const setYouthGk = (v) => { YOUTH_GK = v; };
export const HARD_GK = 0.45;
export const HARD_BLOCK = 0.55;
export const isHard = (match) => !!match.moments?.find((mo) => !mo.done && mo.minute === match.minute)?.hard;

// O círculo de mira mostra AIM_R desvios: o remate cai SEMPRE dentro dele (normal truncada), mais perto do centro.
export const AIM_R = 1.6;
export const AIM_SHRINK = 0.88; // círculo um pouco mais pequeno para todos os remates
export const AIM_MAX = GOAL_H / 2; // o círculo nunca é maior do que a altura da baliza
export const AIM = { trunc: true }; // (para testes: trunc=false volta à dispersão antiga)
// Raio do círculo de mira (metros) para um dado desvio
export const aimRadius = (sigma) => Math.min(sigma * AIM_R * AIM_SHRINK, AIM_MAX);
export function aimOffset(sigma) {
  const s = aimRadius(sigma) / AIM_R;
  let dx, dy;
  do { dx = gauss(); dy = gauss(); } while (AIM.trunc && dx * dx + dy * dy > AIM_R * AIM_R);
  return { x: dx * s, y: dy * s };
}

export function resolveShot(state, match, target, kind = 'remate') {
  const sigma = shotSigma(state, match, kind);
  const off = aimOffset(sigma);
  const actual = { x: target.x + off.x, y: target.y + off.y };
  if (actual.y < 0.08) actual.y = 0.08;
  match.stats.shots++;

  const gk = clamp(match.oppRating + rand(-3, 3), 45, 92);
  let result;
  let gkPoint;
  const postHit = (Math.abs(actual.x) < 0.11 || Math.abs(actual.x - GOAL_W) < 0.11) && actual.y < GOAL_H + 0.05;
  const barHit = Math.abs(actual.y - GOAL_H) < 0.11 && actual.x > 0 && actual.x < GOAL_W;
  if (postHit || barHit) result = postHit ? 'poste' : 'barra';
  else if (actual.x < 0 || actual.x > GOAL_W) result = 'fora';
  else if (actual.y > GOAL_H) result = 'porcima';

  // guarda-redes: a força conta em relação à qualidade de quem remata.
  // Um avançado de topo contra um bom GR continua a ter boas hipóteses; de longe é muito mais difícil.
  const q = shotAttr(state.player, kind) * 0.5 + effectiveOvr(state.player) * 0.5;
  const gkF = clamp(GK_BASE + (gk - q) / 45 + (gk - 70) / 150 + (kind === 'longe' ? 0.35 : 0) + (isHard(match) ? HARD_GK : 0) + (1 - careerPhase(state.player.age ?? 24).f) * YOUTH_GK, 0.05, 1.6);
  const pRead = 0.15 + 0.3 * gkF;
  if (chance(pRead)) {
    gkPoint = { x: clamp(actual.x + gauss() * 0.5, 0.4, GOAL_W - 0.4), y: clamp(actual.y + gauss() * 0.35, 0.3, 2.0) };
  } else {
    const side = weightedPick({ centro: 40, esq: 30, dir: 30 });
    if (side === 'centro') gkPoint = { x: GOAL_W / 2 + gauss() * 0.3, y: rand(0.6, 1.4) };
    else gkPoint = { x: side === 'esq' ? rand(0.9, 2.4) : rand(GOAL_W - 2.4, GOAL_W - 0.9), y: rand(0.3, 1.8) };
  }

  // lance disputado: o defesa pode bloquear o remate antes de chegar à baliza
  if (!result && isHard(match) && chance(HARD_BLOCK)) result = 'bloqueado';
  if (!result) {
    match.stats.shotsOn++;
    const kindReach = { remate: 1, perto: 0.85, longe: 1.6, cabeca: 1 }[kind];
    const kindReflex = { remate: 1, perto: 0.75, longe: 2.6, cabeca: 0.95 }[kind];
    const reach = (0.75 + 0.55 * gkF) * kindReach;
    const dist = Math.hypot(actual.x - gkPoint.x, (actual.y - gkPoint.y) * 1.2);
    const diveSave = dist < reach ? 0.82 : dist < reach + 0.4 ? 0.35 : 0;
    // reflexos: remates perto do centro são mais fáceis de defender, cantos quase impossíveis
    const distCenter = Math.hypot(actual.x - GOAL_W / 2, (actual.y - 0.9) * 1.2);
    let reflex = clamp(0.75 - distCenter * 0.2, 0.02, 0.7) * (0.45 + 0.6 * gkF) * kindReflex;
    if (kind === 'longe') reflex = Math.max(reflex, 0.72 - (q - gk) / 150);
    if (dist > 2.5 && kind !== 'longe') reflex *= 0.3; // atirou-se para o lado errado (de longe tem tempo de reagir)
    // remates fracos (pouco remate/cabeceamento) chegam devagar: o GR defende mais vezes, mesmo bem colocados
    const weak = clamp((WEAK_REF - shotAttr(state.player, kind)) / 45, 0, 0.75);
    const saveP = Math.min(0.95, Math.max(diveSave, reflex) + (1 - Math.max(diveSave, reflex)) * weak * WEAK_K);
    result = chance(saveP) ? 'defesa' : 'golo';
  }

  let delta = 0;
  if (result === 'golo') { match.stats.goals++; delta = 0; }
  else if (result === 'defesa') delta = 0.15;
  else if (result === 'poste' || result === 'barra') delta = 0.05;
  else if (result === 'bloqueado') delta = -0.05;
  else delta = -0.3;
  match.stats.ratingDelta += delta;
  if (result === 'golo') addGoal(match, 'us', state.player.name, false, true);
  return { actual, gkPoint, result };
}

export function passOdds(state, match, choice) {
  const p = state.player;
  const pas = p.attrs.pas * energyFactor(p);
  if (choice === 'seguro') return clamp(0.8 + (pas - match.oppRating) / 150, 0.6, 0.97);
  return clamp(0.35 + (pas - match.oppRating) / 80, 0.15, 0.8);
}

const energyFactor = (p) => 0.85 + 0.15 * (p.energy / 100);

export function resolvePass(state, match, choice, goalBoost = 0) {
  const ok = chance(passOdds(state, match, choice));
  const out = { ok, choice, goal: false, conceded: false };
  if (choice === 'seguro') {
    if (ok) {
      match.stats.ratingDelta += 0.15;
      if (chance(0.12 + goalBoost)) { out.goal = true; match.stats.assists++; addGoal(match, 'us', nameFor(state.world, match.clubId), true); }
    } else match.stats.ratingDelta -= 0.3;
  } else {
    if (ok) {
      match.stats.ratingDelta += 0.4;
      match.stats.keyPasses++;
      if (chance(0.55)) { out.goal = true; match.stats.assists++; addGoal(match, 'us', nameFor(state.world, match.clubId), true); }
    } else {
      match.stats.ratingDelta -= 0.4;
      if (chance(0.1)) { out.conceded = true; addGoal(match, 'them', nameFor(state.world, match.oppId)); match.stats.mistakes++; }
    }
  }
  return out;
}

export function dribbleOdds(state, match) {
  const p = state.player;
  const skill = (p.attrs.dri * 0.6 + p.attrs.vel * 0.4) * energyFactor(p);
  return clamp(0.45 + (skill - match.oppRating) / 70, 0.15, 0.85);
}

export function resolveDribble(state, match) {
  const ok = chance(dribbleOdds(state, match));
  if (ok) match.stats.ratingDelta += 0.25;
  else match.stats.ratingDelta -= 0.3;
  return { ok };
}

// q: qualidade do timing (0..1) para o carrinho; inZone: carregou dentro da zona verde
export function tackleOdds(state, match, choice, q = 0.5, inZone = true) {
  const p = state.player;
  const skill = (p.attrs.def * 0.7 + p.attrs.vel * 0.3) * energyFactor(p);
  if (choice === 'carrinho') {
    // dentro do verde = contacto limpo na bola (o atributo só afina); fora do verde = quase sempre falha
    return inZone ? clamp(0.8 + q * 0.15 + (skill - match.oppRating) / 200, 0.72, 0.97) : clamp(0.08 + (skill - match.oppRating) / 200, 0.03, 0.2);
  }
  return clamp(0.6 + (skill - match.oppRating) / 90, 0.35, 0.88);
}

export function resolveTackle(state, match, choice, q, inZone = true) {
  const ok = chance(tackleOdds(state, match, choice, q, inZone));
  const out = { ok, choice, foul: false, card: null, penalty: false, conceded: false };
  if (ok) {
    match.stats.tackles++;
    match.stats.ratingDelta += choice === 'carrinho' ? 0.5 : 0.2;
    return out;
  }
  if (choice === 'carrinho') {
    if (chance(0.5)) {
      out.foul = true;
      if (chance(0.6)) {
        if (match.stats.yellow >= 1 || chance(0.08)) { out.card = 'vermelho'; sendOff(match, match.stats.yellow >= 1); }
        else { out.card = 'amarelo'; match.stats.yellow++; match.stats.ratingDelta -= 0.2; }
      }
      if (chance(0.2)) {
        out.penalty = true;
        if (chance(0.75)) { out.conceded = true; addGoal(match, 'them', nameFor(state.world, match.oppId) + ' (g.p.)'); }
      }
      match.stats.ratingDelta -= 0.3;
    } else {
      match.stats.ratingDelta -= 0.4;
      if (chance(0.45)) { out.conceded = true; addGoal(match, 'them', nameFor(state.world, match.oppId)); }
    }
  } else {
    match.stats.ratingDelta -= 0.3;
    if (chance(0.3)) { out.conceded = true; addGoal(match, 'them', nameFor(state.world, match.oppId)); }
  }
  if (out.conceded) { match.stats.mistakes++; match.stats.ratingDelta -= 0.3; }
  return out;
}

// ---------- Desmarcação nas costas da defesa ----------
// timing: 'cedo' = fora de jogo, 'tarde' = o defesa chega primeiro, 'certo' = pode isolar-se
export function runOdds(state, match, q = 0.7) {
  const p = state.player;
  const skill = (p.attrs.vel * 0.6 + p.attrs.dri * 0.2 + p.attrs.rem * 0.2) * energyFactor(p);
  return clamp(0.62 + q * 0.3 + (skill - match.oppRating) / 100, 0.55, 0.95);
}

export function resolveRun(state, match, timing, q) {
  if (timing === 'cedo') { match.stats.ratingDelta -= 0.15; match.stats.offsides = (match.stats.offsides || 0) + 1; return { result: 'foradejogo' }; }
  if (timing === 'tarde') { match.stats.ratingDelta -= 0.2; return { result: 'tarde' }; }
  if (!chance(runOdds(state, match, q))) { match.stats.ratingDelta -= 0.1; return { result: 'cortado' }; }
  match.stats.ratingDelta += 0.6; // uma boa desmarcação vale muito na nota
  return { result: 'isolado' };
}

// ---------- Cruzamento (extremos e laterais) ----------
// zone: { defenders } da zona escolhida; q: qualidade do timing (0..1)
export function crossOdds(state, match, zone, q = 0.7, inZone = true) {
  const p = state.player;
  const skill = (p.attrs.pas * 0.7 + p.attrs.vel * 0.15 + p.attrs.dri * 0.15) * energyFactor(p);
  if (!inZone) return clamp(0.1 + (skill - match.oppRating) / 150, 0.03, 0.2);
  return clamp(0.6 + q * 0.25 + (skill - match.oppRating) / 120 - zone.defenders * 0.08, 0.35, 0.95);
}

export function resolveCross(state, match, zone, q, inZone = true) {
  const ok = chance(crossOdds(state, match, zone, q, inZone));
  const out = { ok, goal: false, scorer: null };
  if (!ok) { match.stats.ratingDelta -= 0.25; return out; }
  match.stats.keyPasses++;
  match.stats.ratingDelta += 0.3;
  const pGoal = clamp(0.42 + (match.teamRating - match.oppRating) / 60 - zone.defenders * 0.06, 0.18, 0.7);
  if (chance(pGoal)) {
    out.goal = true;
    out.scorer = nameFor(state.world, match.clubId);
    match.stats.assists++;
    addGoal(match, 'us', out.scorer, true);
  }
  return out;
}

export function aerialOdds(state, match, choice) {
  const p = state.player;
  const ef = energyFactor(p);
  if (choice === 'afastar') return clamp(0.7 + ((p.attrs.cab * 0.7 + p.attrs.fis * 0.3) * ef - match.oppRating) / 80, 0.4, 0.95);
  return clamp(0.45 + ((p.attrs.cab * 0.4 + p.attrs.pas * 0.6) * ef - match.oppRating) / 70, 0.2, 0.85);
}

export function resolveAerial(state, match, choice) {
  const ok = chance(aerialOdds(state, match, choice));
  const out = { ok, choice, conceded: false, counterGoal: false };
  if (ok) {
    match.stats.aerials++;
    match.stats.ratingDelta += choice === 'afastar' ? 0.2 : 0.45;
    if (choice === 'amortecer' && chance(0.1)) { out.counterGoal = true; addGoal(match, 'us', nameFor(state.world, match.clubId)); }
  } else {
    const pGoal = choice === 'afastar' ? 0.35 : 0.5;
    match.stats.ratingDelta -= choice === 'afastar' ? 0.4 : 0.6;
    if (chance(pGoal)) { out.conceded = true; match.stats.mistakes++; addGoal(match, 'them', nameFor(state.world, match.oppId)); }
  }
  return out;
}

// Expulsão: o jogador sai do jogo (sem mais momentos) e a equipa joga com 10. O castigo (1-5 jogos) depende da gravidade.
export const RED_KINDS = [
  { ban: 1, w: 30, text: 'falta para travar uma ocasião clara de golo' },
  { ban: 2, w: 32, text: 'entrada imprudente' },
  { ban: 3, w: 22, text: 'entrada violenta' },
  { ban: 4, w: 10, text: 'jogo violento com risco para o adversário' },
  { ban: 5, w: 6, text: 'agressão a um adversário' },
];
export function sendOff(match, secondYellow = false) {
  const s = match.stats;
  if (s.red) return;
  const kind = secondYellow ? { ban: 1, text: 'segundo amarelo' } : weightedPick(Object.fromEntries(RED_KINDS.map((k, i) => [i, k.w])));
  const k = typeof kind === 'object' ? kind : RED_KINDS[+kind];
  s.red = true; s.redMinute = match.minute; s.redBan = k.ban; s.redReason = k.text;
  if (secondYellow) s.yellow = 2;
  s.ratingDelta -= 1.2 + (k.ban - 1) * 0.1;
  // com menos um em campo, o adversário cria mais perigo até ao fim
  const left = Math.max(0, 90 - match.minute) / 90;
  const extra = poisson((match.lThem || 1.2) * left * 0.45);
  for (let i = 0; i < extra; i++) match.events.push({ minute: randInt(match.minute + 1, 90), kind: 'goal', team: 'them', scorer: null });
  // golos da tua equipa depois da expulsão já não podem ter assistência tua
  for (const e of match.events) if (!e.done && e.minute > match.minute) e.assistByPlayer = false;
}

export function addGoal(match, team, scorer, assistByPlayer = false, byPlayer = false) {
  match.score[team]++;
  (match.goalLog = match.goalLog || []).push({ team, scorer, assistByPlayer, byPlayer });
  const club = team === 'us' ? getTeam(match.clubId) : getTeam(match.oppId);
  let text = `⚽ GOLO ${club.name}! ${scorer}`;
  if (byPlayer) text = `⚽ GOLO! ${scorer} marca para o ${club.name}!`;
  if (assistByPlayer) text += ' (assistência tua)';
  match.feed.push({ minute: match.minute, text, team, big: true });
}

// Processa eventos de fundo até ao minuto indicado
export function advanceTo(state, match, minute) {
  const due = match.events.filter((e) => !e.done && e.minute <= minute).sort((a, b) => a.minute - b.minute);
  for (const e of due) {
    e.done = true;
    match.minute = e.minute;
    if (e.kind === 'goal') {
      if (e.assistByPlayer) match.stats.assists++;
      addGoal(match, e.team, e.scorer || nameFor(state.world, e.team === 'us' ? match.clubId : match.oppId), e.assistByPlayer);
    }
  }
  match.minute = minute;
}

// ---------- Prolongamento e desempate por penáltis ----------

// A eliminatória fica empatada se o jogo acabar agora? (jogo único ou 2.ª mão)
export function tieLevel(state, match) {
  const f = match.fx;
  if (!f || f.kind !== 'ko' || f.leg === 1) return false;
  const gh = match.home ? match.score.us : match.score.them;
  const ga = match.home ? match.score.them : match.score.us;
  if (f.leg === 2) {
    const t = state.world.comps[f.compId]?.rounds?.[f.ri]?.ties?.[f.ti];
    if (!t || !t.leg1) return false;
    return t.leg1.gh + ga === t.leg1.ga + gh;
  }
  return gh === ga;
}

const onPitchAtEnd = (match) => match.lineup.minIn !== null && match.lineup.minOut >= 90 && !match.stats.red;

// 30 minutos de prolongamento (simulados): poucos golos, cansaço extra
export function playExtraTime(state, match) {
  match.extraTime = true;
  const playing = onPitchAtEnd(match);
  if (playing) match.lineup.minOut = 120;
  match.minute = 90;
  match.feed.push({ minute: 90, text: '⏱️ Empate na eliminatória: vamos para prolongamento!', team: 'info' });
  const red = match.stats.red;
  const goals = [];
  for (let i = poisson((match.lUs || 1.2) * 0.28 * (red ? 0.6 : 1)); i > 0; i--) goals.push({ minute: randInt(91, 120), team: 'us' });
  for (let i = poisson((match.lThem || 1.2) * 0.28 * (red ? 1.4 : 1)); i > 0; i--) goals.push({ minute: randInt(91, 120), team: 'them' });
  goals.sort((a, b) => a.minute - b.minute);
  const p = state.player;
  for (const g of goals) {
    match.minute = g.minute;
    if (g.team === 'us' && playing && chance(0.12 + (p.attrs.rem - 60) / 400)) {
      match.stats.goals++; match.stats.shots++; match.stats.shotsOn++; match.stats.ratingDelta += 0.3;
      addGoal(match, 'us', p.name, false, true);
    } else {
      const assist = g.team === 'us' && playing && chance(0.07);
      if (assist) match.stats.assists++;
      addGoal(match, g.team, nameFor(state.world, g.team === 'us' ? match.clubId : match.oppId), assist);
    }
  }
  match.minute = 120;
  match.feed.push({ minute: 120, text: '⏱️ Fim do prolongamento.', team: 'info' });
}

// Desempate: 5 penáltis para cada lado, alternados; depois morte súbita.
export function startShootout(state, match) {
  const p = state.player;
  const names = (clubId, n, avoid = []) => {
    const out = [];
    for (let i = 0; i < 40 && out.length < n; i++) {
      const nm = nameFor(state.world, clubId);
      if (!out.includes(nm) && !avoid.includes(nm)) out.push(nm);
    }
    while (out.length < n) out.push(pick(TEAMMATE_NAMES));
    return out;
  };
  const playing = onPitchAtEnd(match);
  // os melhores rematadores batem o 1.º ou o 5.º (o mais decisivo)
  const slot = playing ? (p.attrs.rem >= 78 ? pick([0, 4]) : p.attrs.rem >= 65 ? randInt(0, 4) : randInt(2, 4)) : -1;
  const us = names(match.clubId, 10, [p.name]);
  if (slot >= 0) us.splice(slot, 0, p.name);
  else us.push(pick(TEAMMATE_NAMES));
  match.shootout = { usFirst: chance(0.5), kicks: [], slot, playerName: slot >= 0 ? p.name : null, takers: { us, them: names(match.oppId, 11) }, winner: null, pk: null };
  match.feed.push({ minute: 120, text: '🎯 Desempate por penáltis!', team: 'info', big: true });
  return match.shootout;
}

export function shootoutScore(so) {
  const sc = { us: 0, them: 0, usT: 0, themT: 0 };
  for (const k of so.kicks) { if (k.side === 'us') { sc.usT++; if (k.scored) sc.us++; } else { sc.themT++; if (k.scored) sc.them++; } }
  return sc;
}

export function nextKickSide(so) {
  const first = so.usFirst ? 'us' : 'them';
  return so.kicks.length % 2 === 0 ? first : (first === 'us' ? 'them' : 'us');
}

// Decide se o desempate já terminou (inclui o fim antecipado nos 5 primeiros)
function checkShootout(so, match) {
  const sc = shootoutScore(so);
  let done = false;
  if (sc.usT <= 5 && sc.themT <= 5) {
    const usLeft = 5 - sc.usT, themLeft = 5 - sc.themT;
    if (sc.us + usLeft < sc.them || sc.them + themLeft < sc.us) done = true;
    else if (sc.usT === 5 && sc.themT === 5 && sc.us !== sc.them) done = true;
  } else if (sc.usT === sc.themT && sc.us !== sc.them) done = true;
  if (done) so.winner = sc.us > sc.them ? match.clubId : match.oppId;
  return done;
}

// É a vez do jogador bater? (na morte súbita volta a bater depois de 11 penáltis)
export const isPlayerKick = (so) => !so.winner && !!so.playerName && nextKickSide(so) === 'us' && so.takers.us[shootoutScore(so).usT % so.takers.us.length] === so.playerName;

// Penálti batido por outro jogador (colega ou adversário)
export function aiKick(state, match) {
  const so = match.shootout;
  if (so.winner) return null;
  const side = nextKickSide(so);
  const sc = shootoutScore(so);
  const idx = side === 'us' ? sc.usT : sc.themT;
  const list = so.takers[side];
  const name = list[idx % list.length];
  const rT = side === 'us' ? match.teamRating : match.oppRating, rG = side === 'us' ? match.oppRating : match.teamRating;
  // a pressão aumenta na morte súbita
  const pScore = clamp(0.76 + (rT - rG) / 150 - (idx >= 5 ? 0.04 : 0), 0.62, 0.88);
  const scored = chance(pScore);
  const how = scored ? pick(['ao canto', 'a meia altura', 'à Panenka', 'forte ao meio', 'rasteiro junto ao poste']) : weightedPick({ 'defendido pelo guarda-redes': 60, 'ao poste': 15, 'por cima': 15, 'ao lado': 10 });
  const kick = { side, name, scored, how };
  so.kicks.push(kick);
  checkShootout(so, match);
  return kick;
}

// O penálti do jogador: escolhe o sítio na baliza (como num remate, mas mais perto e sem defesas)
export function resolvePenalty(state, match, target) {
  const so = match.shootout;
  const p = state.player;
  const sigma = shotSigma(state, match, 'penalti');
  const off = aimOffset(sigma);
  const actual = { x: target.x + off.x, y: target.y + off.y };
  if (actual.y < 0.08) actual.y = 0.08;
  // o guarda-redes escolhe um lado antes do remate (às vezes fica ao meio)
  const side = weightedPick({ esq: 42, centro: 16, dir: 42 });
  const gkPoint = side === 'centro' ? { x: GOAL_W / 2, y: rand(0.5, 1.3) } : { x: side === 'esq' ? rand(1.0, 2.2) : rand(GOAL_W - 2.2, GOAL_W - 1.0), y: rand(0.3, 1.5) };
  let result;
  const postHit = (Math.abs(actual.x) < 0.11 || Math.abs(actual.x - GOAL_W) < 0.11) && actual.y < GOAL_H + 0.05;
  const barHit = Math.abs(actual.y - GOAL_H) < 0.11 && actual.x > 0 && actual.x < GOAL_W;
  if (postHit || barHit) result = postHit ? 'poste' : 'barra';
  else if (actual.x < 0 || actual.x > GOAL_W) result = 'fora';
  else if (actual.y > GOAL_H) result = 'porcima';
  else {
    const dist = Math.hypot(actual.x - gkPoint.x, (actual.y - gkPoint.y) * 1.2);
    const gkF = clamp(0.5 + (match.oppRating - p.attrs.rem) / 100, 0.25, 0.8);
    const saveP = dist < 0.9 ? 0.85 * gkF + 0.1 : dist < 1.5 ? 0.35 * gkF : 0.02;
    result = chance(saveP) ? 'defesa' : 'golo';
  }
  const scored = result === 'golo';
  so.kicks.push({ side: 'us', name: p.name, scored, how: { golo: 'golo', defesa: 'defendido pelo guarda-redes', fora: 'ao lado', porcima: 'por cima', poste: 'ao poste', barra: 'na barra' }[result], me: true });
  match.stats.ratingDelta += scored ? 0.15 : -0.35;
  checkShootout(so, match);
  return { actual, gkPoint, result };
}

// ---------- Fim do jogo ----------

const POS_BG = {
  tackles: { DC: 2.2, LAT: 1.8, MC: 1.8, MO: 0.6, EXT: 0.5, PL: 0.3 },
  aerials: { DC: 3, PL: 2.5, MC: 1, LAT: 0.8, MO: 0.4, EXT: 0.4 },
  keyPasses: { MO: 2, MC: 1.5, EXT: 1.5, LAT: 0.8, PL: 0.7, DC: 0.3 },
};

export function finalizeMatch(state, match) {
  const p = state.player;
  const world = state.world;
  advanceTo(state, match, 90);
  if (match.extraTime) match.minute = 120;
  match.finished = true;
  const s = match.stats;
  const plays = match.lineup.minIn !== null;
  const minOut = s.red ? Math.min(match.lineup.minOut, s.redMinute || 90) : match.lineup.minOut;
  const minutes = plays ? Math.max(1, minOut - match.lineup.minIn) : 0;
  const result = match.score.us > match.score.them ? 'V' : match.score.us < match.score.them ? 'D' : 'E';

  // registar o resultado na competição
  const gh = match.home ? match.score.us : match.score.them;
  const ga = match.home ? match.score.them : match.score.us;
  if (match.fx.kind === 'league') {
    const league = world.leagues[match.fx.leagueId];
    recordResult(league, match.fx.h, match.fx.a, gh, ga);
    league.results.push({ round: match.round, h: match.fx.h, a: match.fx.a, gh, ga });
  } else {
    const so = match.shootout;
    const tie = recordFixture(world, match.fx, gh, ga, so?.winner || null);
    if (tie && tie.pens) {
      const sc = so ? shootoutScore(so) : null;
      match.pens = { winner: tie.winner, score: sc ? `${sc.us}-${sc.them}` : null };
      match.feed.push({ minute: 120, text: `🎯 Penáltis${sc ? ` (${sc.us}-${sc.them})` : ''}: ${tie.winner === match.clubId ? 'a tua equipa vence' : 'a tua equipa perde'} no desempate!`, team: tie.winner === match.clubId ? 'us' : 'them', big: true });
    }
    if (tie) match.qualified = tie.winner === match.clubId;
  }

  let rating = null;
  if (plays) {
    const f = minutes / 90;
    const bg = {};
    for (const k of ['tackles', 'aerials', 'keyPasses']) {
      const attr = k === 'tackles' ? p.attrs.def : k === 'aerials' ? p.attrs.cab : p.attrs.pas;
      const exp = (attr / 60) * f * POS_BG[k][p.position];
      bg[k] = poisson(exp);
      s[k] += bg[k];
      s.ratingDelta += (bg[k] - exp) * 0.06;
    }
    const eff = effectiveOvr(p);
    let r = 6.0 + (eff - match.teamRating) * 0.03 + gauss() * 0.3 + s.ratingDelta;
    r += s.goals * 1.1 + s.assists * 0.7;
    r += result === 'V' ? 0.3 : result === 'D' ? -0.25 : 0;
    if (POSITIONS[p.position].group === 'DEF' && minutes >= 60) {
      if (match.score.them === 0) r += 0.4;
      r -= match.score.them * 0.12;
    }
    if (minutes < 30) r = 6 + (r - 6) * 0.7;
    rating = Math.round(clamp(r, 3, 10) * 10) / 10;

    // energia e lesões
    const cost = (minutes / 90) * 32 * clamp(1.35 - ((p.attrs.res ?? 50) / 100) * 0.7, 0.6, 1.1);
    const fx = effects(p);
    const injRisk = f * (0.035 + Math.max(0, 45 - p.energy) / 250) * Math.max(0.2, 1 + fx.injury);
    p.energy = clamp(p.energy - cost, 0, 100);
    if (chance(injRisk)) match.injury = injure(p, 'jogo');
    matchXp(p, minutes, rating);
    p.recentRatings.push(rating);
    if (p.recentRatings.length > 10) p.recentRatings.shift();
  }

  if (match.national) {
    if (match.lineup.status === 'castigado') p.natSuspended = Math.max(0, (p.natSuspended || 1) - 1);
    if (s.red) p.natSuspended = s.redBan || 1;
    if (plays) {
      p.caps++; p.intGoals += s.goals;
      // estatísticas da seleção por época (os torneios de verão contam para a época que acabou)
      const y = state.phase === 'offseason' ? world.year - 1 : world.year;
      if (!p.natSeasons) p.natSeasons = {};
      const ns = p.natSeasons[y] || (p.natSeasons[y] = { apps: 0, goals: 0, assists: 0, rs: 0, team: match.clubId });
      ns.apps++; ns.goals += s.goals; ns.assists += s.assists; ns.rs += rating || 0;
    }
    match.rating = rating; match.minutesPlayed = minutes; match.result = result;
    recordGame(world, match.compId, match.fx.h, match.fx.a, gh, ga, {
      goals: goalsFromLog(world, match, match.clubId, match.oppId),
      user: rating !== null ? { teamId: match.clubId, name: p.name, pos: p.position, rating } : null,
    });
    return match;
  }
  if (p.trialGames > 0 && plays) p.trialGames--;
  if (match.lineup.status === 'castigado') p.suspended = Math.max(0, (p.suspended || 1) - 1);
  if (s.red) p.suspended = Math.max(p.suspended || 0, s.redBan || 1);

  const ss = p.season;
  if (plays) {
    ss.apps++;
    if (match.lineup.status === 'titular') ss.starts++;
    ss.minutes += minutes;
    ss.goals += s.goals;
    ss.assists += s.assists;
    ss.tackles += s.tackles;
    ss.aerials += s.aerials;
    ss.keyPasses += s.keyPasses;
    ss.ratings.push(rating);
    if (match.score.them === 0 && minutes >= 60) ss.cleanSheets++;
    ss.yellows += s.yellow;
    if (s.red) ss.reds++;
  }
  // estatísticas da competição (melhores marcadores, assistências, jogos sem sofrer, média)
  recordGame(world, match.compId, match.fx.h, match.fx.a, gh, ga, {
    goals: goalsFromLog(world, match, match.clubId, match.oppId),
    user: rating !== null ? { teamId: match.clubId, name: p.name, pos: p.position, rating } : null,
  });

  match.rating = rating;
  match.minutesPlayed = minutes;
  match.result = result;
  return match;
}
