// Estatísticas por competição: golos, assistências, jogos sem sofrer, jogos e nota média.
// world.cstats[compId] = { players: { [id]: { name, pos, teamId, g, a, cs, apps, rs } }, teamGames: { [teamId]: n } }
// O jogador do utilizador usa a chave 'me'.
import { pickScorer, pickAssister, findPlayer, keeper } from './squads.js';
import { chance, clamp, gauss } from './utils.js';

export function resetStats(world) { world.cstats = {}; }

function comp(world, compId) {
  if (!world.cstats) world.cstats = {};
  if (!world.cstats[compId]) world.cstats[compId] = { players: {}, teamGames: {} };
  return world.cstats[compId];
}

function row(c, key, base) {
  if (!c.players[key]) c.players[key] = { ...base, g: 0, a: 0, cs: 0, apps: 0, rs: 0 };
  return c.players[key];
}

// detail.goals: [{ teamId, scorer: obj|'me', assist: obj|'me'|null }] (se não vier, é gerado)
// detail.user: { teamId, name, pos, rating } se o utilizador jogou
export function recordGame(world, compId, h, a, gh, ga, detail = {}) {
  const c = comp(world, compId);
  c.teamGames[h] = (c.teamGames[h] || 0) + 1;
  c.teamGames[a] = (c.teamGames[a] || 0) + 1;

  let goals = detail.goals;
  if (!goals) {
    goals = [];
    for (const [teamId, n] of [[h, gh], [a, ga]]) {
      for (let i = 0; i < n; i++) {
        const scorer = pickScorer(world, teamId);
        goals.push({ teamId, scorer, assist: chance(0.72) ? pickAssister(world, teamId, scorer) : null });
      }
    }
  }

  const per = new Map(); // obj/'me' -> {g, a}
  const bump = (who, k) => { if (!who) return; const r = per.get(who) || { g: 0, a: 0 }; r[k]++; per.set(who, r); };
  for (const g of goals) { bump(g.scorer, 'g'); bump(g.assist, 'a'); }

  for (const [teamId, gf, gc] of [[h, gh, ga], [a, ga, gh]]) {
    const sq = world.squads?.[teamId] || [];
    const res = gf > gc ? 0.35 : gf < gc ? -0.3 : 0;
    for (const pl of sq) {
      const r = row(c, pl.id, { name: pl.name, pos: pl.pos, teamId });
      r.teamId = teamId; r.name = pl.name;
      const ga2 = per.get(pl) || { g: 0, a: 0 };
      r.g += ga2.g; r.a += ga2.a; r.apps++;
      let rating = 6.4 + res + ga2.g * 0.9 + ga2.a * 0.5 + ((pl.ovr || 70) - 75) * 0.02 + gauss() * 0.45;
      if (pl.pos === 'GR') { rating += gc === 0 ? 0.7 : -0.15 * gc; if (gc === 0) r.cs++; }
      else if ((pl.pos === 'DC' || pl.pos === 'LAT') && gc === 0) rating += 0.35;
      r.rs = Math.round((r.rs + clamp(rating, 4.5, 10)) * 10) / 10; // 1 casa decimal (gravação mais pequena)
    }
  }

  if (detail.user) {
    const u = detail.user;
    const r = row(c, 'me', { name: u.name, pos: u.pos, teamId: u.teamId });
    r.teamId = u.teamId; r.name = u.name;
    const ga2 = per.get('me') || { g: 0, a: 0 };
    r.g += ga2.g; r.a += ga2.a; r.apps++; r.rs = Math.round((r.rs + u.rating) * 10) / 10;
  }
}

// Converte o relato de um jogo do utilizador em golos atribuídos (para recordGame)
export function goalsFromLog(world, match, userTeam, oppTeam) {
  return (match.goalLog || []).map((g) => {
    const teamId = g.team === 'us' ? userTeam : oppTeam;
    if (g.byPlayer) return { teamId, scorer: 'me', assist: chance(0.6) ? pickAssister(world, teamId) : null };
    const scorer = findPlayer(world, teamId, g.scorer) || pickScorer(world, teamId);
    const assist = g.team === 'us' && g.assistByPlayer ? 'me' : chance(0.72) ? pickAssister(world, teamId, scorer) : null;
    return { teamId, scorer, assist };
  });
}

export const maxTeamGames = (world, compId) => Math.max(0, ...Object.values(world.cstats?.[compId]?.teamGames || {}));

// Tabelas de líderes. A melhor média exige ter jogado pelo menos 20% dos jogos da competição.
export function compLeaders(world, compId, n = 10) {
  const c = world.cstats?.[compId];
  if (!c) return { goals: [], assists: [], cleanSheets: [], average: [], minApps: 0 };
  const rows = Object.entries(c.players).map(([id, r]) => ({ id, ...r, me: id === 'me', avg: r.apps ? r.rs / r.apps : 0 }));
  const minApps = Math.max(1, Math.ceil(0.2 * maxTeamGames(world, compId)));
  const top = (key, filter = () => true) => rows.filter((r) => filter(r) && r[key] > 0).sort((x, y) => y[key] - x[key] || (y.me ? 1 : 0) - (x.me ? 1 : 0)).slice(0, n);
  return {
    goals: top('g'),
    assists: top('a'),
    cleanSheets: top('cs', (r) => r.pos === 'GR'),
    average: top('avg', (r) => r.apps >= minApps),
    minApps,
  };
}

// Totais da época de um jogador (soma de todas as competições escolhidas)
export function seasonTotals(world, compFilter = () => true) {
  const out = {};
  for (const [compId, c] of Object.entries(world.cstats || {})) {
    if (!compFilter(compId)) continue;
    for (const [id, r] of Object.entries(c.players)) {
      const t = out[id] || (out[id] = { id, name: r.name, pos: r.pos, teamId: r.teamId, g: 0, a: 0, cs: 0, apps: 0, rs: 0, byComp: {} });
      t.g += r.g; t.a += r.a; t.cs += r.cs; t.apps += r.apps; t.rs += r.rs;
      t.byComp[compId] = { g: r.g, a: r.a };
      if (!compId.startsWith('nat')) t.teamId = r.teamId;
    }
  }
  return out;
}

export { keeper };
