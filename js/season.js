// Mundo: calendários, simulação de jornadas, classificações, subidas/descidas.
import { LEAGUES, CLUBS, PROMOTION, B_PARENT } from './data/leagues.js';
import { shuffle, poisson, clamp, rand } from './utils.js';
import { ensureSquads, ageSquads } from './squads.js';
import { recordGame, resetStats, compLeaders, maxTeamGames } from './stats.js';
import { setupComps } from './comps.js';
import { REAL_HISTORY } from './data/history.js';

export function createWorld(year) {
  const world = { year, week: 0, clubRating: {}, clubLeague: {}, leagues: {} };
  for (const c of Object.values(CLUBS)) {
    world.clubRating[c.id] = c.baseRating;
    world.clubLeague[c.id] = c.league;
  }
  ensureSquads(world);
  setupSeason(world);
  return world;
}

export function setupSeason(world) {
  world.week = 0;
  resetStats(world);
  world.leagues = {};
  for (const l of LEAGUES) {
    const clubs = Object.keys(world.clubLeague).filter((id) => world.clubLeague[id] === l.id);
    world.leagues[l.id] = {
      clubs,
      fixtures: buildFixtures(clubs, leagueCycles(clubs.length)),
      table: Object.fromEntries(clubs.map((id) => [id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }])),
      played: 0,
      results: [],
    };
  }
  world.comps = setupComps(world);
  addRealHistory(world);
}

// Histórico da vida real (2016/17 a 2025/26) antes das épocas jogadas no jogo (também em gravações antigas)
export function addRealHistory(world) {
  if (world.realHistory === 1) return;
  if (!world.compHistory) world.compHistory = {};
  for (const [cid, list] of Object.entries(REAL_HISTORY)) {
    const cur = world.compHistory[cid] || (world.compHistory[cid] = []);
    for (const e of list) if (!cur.some((x) => x.year === e.year)) cur.push(JSON.parse(JSON.stringify(e)));
    cur.sort((a, b) => a.year - b.year);
  }
  world.realHistory = 1;
}

// Gravações antigas: acrescenta clubes/ligas novos (simulando as jornadas já passadas)
export function ensureNewLeagues(world) {
  let added = false;
  for (const c of Object.values(CLUBS)) {
    if (world.clubRating[c.id] == null) { world.clubRating[c.id] = c.baseRating; world.clubLeague[c.id] = c.league; added = true; }
  }
  if (!added) return;
  ensureSquads(world);
  for (const l of LEAGUES) {
    if (world.leagues[l.id]) continue;
    const clubs = Object.keys(world.clubLeague).filter((id) => world.clubLeague[id] === l.id);
    world.leagues[l.id] = { clubs, fixtures: buildFixtures(clubs, leagueCycles(clubs.length)), table: Object.fromEntries(clubs.map((id) => [id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }])), played: 0, results: [] };
    const lg = world.leagues[l.id];
    for (let r = 0; r < Math.min(world.week, lg.fixtures.length); r++) {
      for (const [h, a] of lg.fixtures[r]) { const [gh, ga] = simScore(world.clubRating[h], world.clubRating[a]); recordResult(lg, h, a, gh, ga); recordGame(world, l.id, h, a, gh, ga); }
      lg.played = r + 1;
    }
  }
}

// Gravações antigas (sem taças/Europa): cria as competições e simula as semanas já passadas
export function ensureComps(world, simulateWeek) {
  if (!world.cstats) world.cstats = {};
  if (!world.compHistory && world.lastSeason) recordHistory(world, world.lastSeason); // gravações antigas: começa pela última época
  addRealHistory(world);
  ensureNewLeagues(world);
  if (world.comps) return;
  ensureSquads(world);
  world.comps = setupComps(world);
  for (let w = 0; w < world.week; w++) simulateWeek(world, w);
}

// Método do círculo (cycles = nº de voltas; 2 = ida e volta)
export function buildFixtures(clubIds, cycles = 2) {
  const teams = shuffle(clubIds);
  if (teams.length % 2) teams.push(null);
  const n = teams.length;
  const rounds = [];
  const arr = [...teams];
  for (let r = 0; r < n - 1; r++) {
    const round = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      if (a && b) round.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(round);
    arr.splice(1, 0, arr.pop());
  }
  // várias voltas (ida, volta, ida...) para ligas pequenas terem uma época de tamanho normal
  const out = [];
  for (let c = 0; c < cycles; c++) out.push(...(c % 2 === 0 ? rounds : rounds.map((round) => round.map(([h, a]) => [a, h]))));
  return out;
}

// Nº de voltas para a época ter ~33-38 jornadas (ex.: 10 equipas = 4 voltas, 12 = 3, 18 = 2)
export const leagueCycles = (n) => Math.max(2, Math.round(34 / Math.max(1, n - 1)));

export function expectedGoals(rH, rA) {
  let d = rH - rA + 2; // vantagem de casa
  // diferenças enormes (ex.: campeão de San Marino contra um gigante): limite suave para não haver 0-10
  if (Math.abs(d) > 18) d = Math.sign(d) * (18 + (Math.abs(d) - 18) * 0.3);
  // diferenças grandes de força dão menos golos do que antes (goleadas raras, artilheiros realistas)
  return { home: 1.35 * Math.exp(d / 19), away: 1.1 * Math.exp(-d / 19) };
}

export function simScore(rH, rA) {
  const xg = expectedGoals(rH, rA);
  return [poisson(xg.home), poisson(xg.away)];
}

export function recordResult(league, h, a, gh, ga) {
  const th = league.table[h], ta = league.table[a];
  th.p++; ta.p++;
  th.gf += gh; th.ga += ga; ta.gf += ga; ta.ga += gh;
  if (gh > ga) { th.w++; th.pts += 3; ta.l++; }
  else if (gh < ga) { ta.w++; ta.pts += 3; th.l++; }
  else { th.d++; ta.d++; th.pts++; ta.pts++; }
}

// Simula a jornada `round` em todas as ligas exceto o jogo indicado (o do jogador)
export function simulateRound(world, round, skip) {
  for (const [lid, league] of Object.entries(world.leagues)) {
    const fixtures = league.fixtures[round];
    if (!fixtures || league.played > round) continue;
    for (const [h, a] of fixtures) {
      if (skip && skip.h === h && skip.a === a) continue;
      const [gh, ga] = simScore(world.clubRating[h], world.clubRating[a]);
      recordResult(league, h, a, gh, ga);
      recordGame(world, lid, h, a, gh, ga);
      league.results.push({ round, h, a, gh, ga });
    }
    league.played = round + 1;
  }
}

export function finishRemainingRounds(world) {
  for (const [lid, league] of Object.entries(world.leagues)) {
    for (let r = league.played; r < league.fixtures.length; r++) {
      for (const [h, a] of league.fixtures[r]) {
        const [gh, ga] = simScore(world.clubRating[h], world.clubRating[a]);
        recordResult(league, h, a, gh, ga);
        recordGame(world, lid, h, a, gh, ga);
      }
    }
    league.played = league.fixtures.length;
  }
}

export function standings(league) {
  return Object.entries(league.table)
    .map(([id, r]) => ({ id, ...r, gd: r.gf - r.ga }))
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf);
}

export function findFixture(world, clubId, round) {
  const lid = world.clubLeague[clubId];
  const fixtures = world.leagues[lid].fixtures[round];
  if (!fixtures) return null;
  const f = fixtures.find(([h, a]) => h === clubId || a === clubId);
  if (!f) return null;
  return { h: f[0], a: f[1], home: f[0] === clubId, opp: f[0] === clubId ? f[1] : f[0], leagueId: lid };
}

// Equipas B (reservas) não podem subir de divisão. Usa o id interno para não depender do nome mostrado.
const B_TEAMS = new Set(Object.keys(B_PARENT));
const isBTeam = (id) => B_TEAMS.has(id);

// Fim de época: subidas/descidas (ver PROMOTION), variação de força dos clubes, envelhecer plantéis
// Guarda tabelas, líderes e a posição do utilizador em cada competição (para o defeso)
function snapshotSeason(world) {
  const tables = {}, leaders = {}, me = {}, champions = {}, runnersUp = {}, semis = {};
  for (const [lid, lg] of Object.entries(world.leagues)) tables[lid] = standings(lg).map(({ id, p, w, d, l, gf, ga, pts, gd }) => ({ id, p, w, d, l, gf, ga, pts, gd }));
  for (const [cid, c] of Object.entries(world.cstats || {})) {
    leaders[cid] = compLeaders(world, cid, 10);
    const mine = c.players.me;
    if (!mine) continue;
    const rows = Object.entries(c.players).map(([id, r]) => ({ id, ...r, avg: r.apps ? r.rs / r.apps : 0 }));
    const minApps = Math.max(1, Math.ceil(0.2 * maxTeamGames(world, cid)));
    const rankOf = (key, list) => {
      const sorted = list.filter((r) => r[key] > 0 || r.id === 'me').sort((a, b) => b[key] - a[key]);
      const i = sorted.findIndex((r) => r.id === 'me');
      const top = sorted.find((r) => r.id !== 'me');
      return { rank: i + 1, top: top ? { name: top.name, teamId: top.teamId, v: top[key] } : null };
    };
    const eligible = rows.filter((r) => r.apps >= minApps);
    me[cid] = {
      apps: mine.apps, g: mine.g, a: mine.a, avg: mine.apps ? mine.rs / mine.apps : 0,
      goals: rankOf('g', rows), assists: rankOf('a', rows),
      average: mine.apps >= minApps ? rankOf('avg', eligible) : null,
    };
  }
  for (const c of Object.values(world.comps || {})) {
    if (!c.champion || c.summer) continue;
    champions[c.id] = c.champion;
    const fin = c.rounds?.[c.rounds.length - 1]?.ties?.[0];
    if (fin) runnersUp[c.id] = fin.winner === fin.h ? fin.a : fin.h;
    const semi = c.rounds?.[c.rounds.length - 2];
    if (semi && semi.ties.length === 2) semis[c.id] = semi.ties.map((t) => (t.winner === t.h ? t.a : t.h));
  }
  return { year: world.year, tables, leaders, me, champions, runnersUp, semis };
}

// Histórico de todas as épocas: top 3 de cada liga e pódio de cada taça/competição (botão ℹ️ nas Competições)
export function recordHistory(world, ls) {
  if (!ls) return;
  if (!world.compHistory) world.compHistory = {};
  const push = (id, entry) => {
    const list = world.compHistory[id] || (world.compHistory[id] = []);
    if (!list.some((e) => e.year === entry.year)) list.push(entry);
  };
  for (const [lid, rows] of Object.entries(ls.tables || {})) {
    if (rows.length) push(lid, { year: ls.year, top: rows.slice(0, 3).map((r) => r.id), pts: rows.slice(0, 3).map((r) => r.pts) });
  }
  for (const [cid, champ] of Object.entries(ls.champions || {})) {
    push(cid, { year: ls.year, top: [champ, ls.runnersUp?.[cid] || null], semis: ls.semis?.[cid] || [] });
  }
}

export function endSeasonWorld(world) {
  const changes = { promoted: [], relegated: [] };
  world.lastSeason = snapshotSeason(world);
  recordHistory(world, world.lastSeason);
  // seleções: vencedores da Liga das Seleções (Final Four) e apurados da qualificação (Europeu/Mundial)
  world.lastNatWinners = world.comps?.nat_league?.groupWinners || null;
  world.lastQualified = world.comps?.nat_qual?.qualified || null;
  // classificações finais (usadas para o apuramento europeu da época seguinte)
  world.lastStandings = Object.fromEntries(Object.entries(world.leagues).map(([lid, lg]) => [lid, standings(lg).map((r) => r.id)]));
  const up = [], down = [];
  for (const rule of PROMOTION) {
    if (!world.leagues[rule.top] || !world.leagues[rule.bottom]) continue;
    const d = standings(world.leagues[rule.top]).slice(-rule.n).map((r) => r.id);
    const u = standings(world.leagues[rule.bottom]).filter((r) => !isBTeam(r.id)).slice(0, rule.n).map((r) => r.id);
    for (const id of d) { world.clubLeague[id] = rule.bottom; changes.relegated.push(id); down.push(id); }
    for (const id of u) { world.clubLeague[id] = rule.top; changes.promoted.push(id); up.push(id); }
  }

  // variação de rating: regressa à base + desempenho
  for (const [lid, league] of Object.entries(world.leagues)) {
    const st = standings(league);
    st.forEach((row, i) => {
      const pos = i / (st.length - 1); // 0 = campeão
      const base = CLUBS[row.id].baseRating;
      let r = world.clubRating[row.id];
      r += (0.5 - pos) * 1.6 + rand(-1.2, 1.2);
      r += (base - r) * 0.3;
      world.clubRating[row.id] = clamp(Math.round(r * 10) / 10, 48, 92);
    });
  }
  // clubes promovidos ganham força, despromovidos perdem
  for (const id of up) world.clubRating[id] = world.clubRating[id] + 3;
  for (const id of down) world.clubRating[id] = world.clubRating[id] - 2;

  ageSquads(world);
  world.year += 1;
  setupSeason(world);
  return changes;
}

export const seasonLabel = (year) => `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
