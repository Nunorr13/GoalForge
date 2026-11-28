// Mundo: calendários, simulação de jornadas, classificações, subidas/descidas.
import { LEAGUES, CLUBS } from './data/leagues.js';
import { shuffle, poisson, clamp, rand } from './utils.js';
import { ensureSquads, resetSquadStats, creditSimMatch } from './squads.js';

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
  resetSquadStats(world);
  world.leagues = {};
  for (const l of LEAGUES) {
    const clubs = Object.keys(world.clubLeague).filter((id) => world.clubLeague[id] === l.id);
    world.leagues[l.id] = {
      clubs,
      fixtures: buildFixtures(clubs),
      table: Object.fromEntries(clubs.map((id) => [id, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }])),
      played: 0,
      results: [],
    };
  }
}

// Método do círculo, ida e volta
export function buildFixtures(clubIds) {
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
  const second = rounds.map((round) => round.map(([h, a]) => [a, h]));
  return [...rounds, ...second];
}

export function expectedGoals(rH, rA) {
  const d = rH - rA + 2; // vantagem de casa
  return { home: 1.3 * Math.exp(d / 14), away: 1.05 * Math.exp(-d / 14) };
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
      creditSimMatch(world, h, a, gh, ga);
      league.results.push({ round, h, a, gh, ga });
    }
    league.played = round + 1;
  }
}

export function finishRemainingRounds(world) {
  for (const league of Object.values(world.leagues)) {
    for (let r = league.played; r < league.fixtures.length; r++) {
      for (const [h, a] of league.fixtures[r]) {
        const [gh, ga] = simScore(world.clubRating[h], world.clubRating[a]);
        recordResult(league, h, a, gh, ga);
        creditSimMatch(world, h, a, gh, ga);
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
const B_TEAMS = new Set(['benficab', 'portob', 'sportingb']);
const isBTeam = (id) => B_TEAMS.has(id);

// Fim de época: subidas/descidas entre Liga Lusa e Segunda Liga Lusa, variação de força dos clubes
export function endSeasonWorld(world) {
  const changes = { promoted: [], relegated: [] };
  const pt1 = standings(world.leagues.pt1);
  const pt2 = standings(world.leagues.pt2);
  const down = pt1.slice(-2).map((r) => r.id);
  const up = pt2.filter((r) => !isBTeam(r.id)).slice(0, 2).map((r) => r.id);
  for (const id of down) { world.clubLeague[id] = 'pt2'; changes.relegated.push(id); }
  for (const id of up) { world.clubLeague[id] = 'pt1'; changes.promoted.push(id); }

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
  for (const id of up) world.clubRating[id] = Math.max(world.clubRating[id] + 3, 63);
  for (const id of down) world.clubRating[id] = Math.min(world.clubRating[id] - 2, 62);

  world.year += 1;
  setupSeason(world);
  return changes;
}

export const seasonLabel = (year) => `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
