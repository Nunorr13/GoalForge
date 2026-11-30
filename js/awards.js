// Prémios individuais de fim de época (todos os jogadores do mundo, incluindo o utilizador).
import { seasonTotals } from './stats.js';
import { LEAGUES, leagueById } from './data/leagues.js';
import { getTeam } from './data/nations.js';
import { EURO_DEFS, CUP_DEFS } from './comps.js';
import { standings, seasonLabel } from './season.js';
import { inbox } from './inbox.js';
import { addNews } from './news.js';
import { clamp, shuffle } from './utils.js';
import { randomAvatar } from './avatar.js';

export const AWARDS = {
  bola: { name: "Bola d'Ouro", icon: '🏆', rep: 8, desc: 'Melhor jogador do mundo na época' },
  jovem: { name: "Jovem d'Ouro", icon: '🌟', rep: 3, desc: 'Melhor jogador com 21 anos ou menos' },
  chuteira: { name: "Chuteira d'Ouro", icon: '👟', rep: 5, desc: 'Melhor marcador das ligas (golos com peso pela força da liga)' },
  garcom: { name: "Garçom d'Ouro", icon: '🎯', rep: 3, desc: 'Mais assistências na época, em todas as competições' },
  mega: { name: "Mega Bola d'Ouro", icon: '👑', rep: 12, desc: 'Melhor jogador da década' },
};

const LEAGUE_IDS = new Set(LEAGUES.map((l) => l.id));
const tierWeight = { 1: 2, 2: 1.5, 3: 1, 4: 0.7 };

// Bónus por títulos coletivos da equipa do jogador
function honours(world) {
  const bonus = {};
  const add = (id, v) => { if (id) bonus[id] = (bonus[id] || 0) + v; };
  for (const l of LEAGUES) {
    const top = world.leagues[l.id] && standings(world.leagues[l.id])[0];
    if (top) add(top.id, { 1: 6, 2: 4, 3: 2, 4: 1 }[l.tier]);
  }
  for (const d of EURO_DEFS) add(world.comps?.[d.id]?.champion, { 1: 12, 2: 6, 3: 3 }[d.tier] * ((d.region || 'eu') === 'eu' ? 1 : 0.6));
  for (const d of CUP_DEFS) add(world.comps?.[d.id]?.champion, 3);
  return bonus;
}

export function computeSeasonAwards(state, userOvr, userAge) {
  const world = state.world;
  const p = state.player;
  const totals = seasonTotals(world);
  const info = {};
  for (const sq of Object.values(world.squads || {})) for (const pl of sq) info[pl.id] = pl;
  const bonus = honours(world);

  const cands = Object.values(totals).map((t) => {
    const me = t.id === 'me';
    const pl = info[t.id] || {};
    const ovrVal = me ? userOvr : pl.ovr || 70;
    const age = me ? userAge : pl.age || 25;
    const lg = leagueById(world.clubLeague[t.teamId]);
    const avg = t.apps ? t.rs / t.apps : 0;
    const score = avg * 10 + t.g * 0.9 + t.a * 0.6 + (t.pos === 'GR' ? t.cs * 0.5 : 0) + (ovrVal - 75) * 0.8
      + (bonus[t.teamId] || 0) + (lg ? { 1: 4, 2: 1, 3: -3, 4: -6 }[lg.tier] : 0);
    let leagueGoals = 0;
    for (const [cid, v] of Object.entries(t.byComp)) if (LEAGUE_IDS.has(cid)) leagueGoals += v.g * tierWeight[leagueById(cid).tier];
    return { ...t, me, age, ovr: ovrVal, avg, score, leagueGoals };
  }).filter((c) => c.apps >= 20);

  const best = (list, key) => [...list].sort((a, b) => b[key] - a[key])[0] || null;
  const winners = {
    bola: best(cands, 'score'),
    jovem: best(cands.filter((c) => c.age <= 21), 'score'),
    chuteira: best(cands, 'leagueGoals'),
    garcom: best(cands, 'a'),
  };

  // Mega Bola d'Ouro: pontos acumulados na década (top 30 de cada época)
  world.decade = world.decade || {};
  [...cands].sort((a, b) => b.score - a.score).slice(0, 30).forEach((c, i) => {
    const d = world.decade[c.id] || (world.decade[c.id] = { name: c.name, teamId: c.teamId, pts: 0 });
    d.pts += 30 - i + (i === 0 ? 15 : 0);
    d.name = c.name; d.teamId = c.teamId;
  });
  const year = world.year;
  if (year % 10 === 9) {
    const [id, d] = Object.entries(world.decade).sort((a, b) => b[1].pts - a[1].pts)[0] || [];
    if (id) winners.mega = { id, me: id === 'me', name: d.name, teamId: d.teamId, decade: `${year - 9}-${year}` };
    world.decade = {};
  }

  // Gala: se o jogador estiver no top 3 da Bola d'Ouro, há cerimónia animada (os outros 2 nomeados são genéricos)
  const podium = [...cands].sort((a, b) => b.score - a.score).slice(0, 3);
  const inGala = podium.some((c) => c.me);
  if (inGala) {
    const nominees = shuffle(podium.map((c) => ({ name: c.me ? p.name : c.name, teamId: c.teamId, me: !!c.me, winner: c === podium[0], avatar: c.me ? p.avatar : randomAvatar(), g: c.g, a: c.a, avg: Math.round(c.avg * 100) / 100 })));
    (state.celebrations = state.celebrations || []).push({ type: 'gala', year, nominees });
  }

  const entry = { year, winners: {} };
  const userLines = [];
  for (const [k, w] of Object.entries(winners)) {
    if (!w) continue;
    const a = AWARDS[k];
    const value = k === 'chuteira' ? `${w.byComp ? Object.entries(w.byComp).filter(([c]) => LEAGUE_IDS.has(c)).reduce((s, [, v]) => s + v.g, 0) : 0} golos na liga`
      : k === 'garcom' ? `${w.a} assistências` : k === 'mega' ? `Década ${w.decade}` : `nota média ${w.avg.toFixed(2)} · ${w.g} golos · ${w.a} assist.`;
    entry.winners[k] = { id: w.id, me: !!w.me, name: w.me ? p.name : w.name, teamId: w.teamId, value };
    const team = getTeam(w.teamId)?.name || '';
    addNews(state, 'resultado', `${a.icon} ${w.me ? p.name : w.name} vence ${a.name === 'Mega Bola d\'Ouro' ? 'a' : 'a'} ${a.name}`,
      `${a.desc}: **${w.me ? p.name : w.name}** (${team}) — ${value}.`);
    if (w.me) {
      p.awards.push({ name: a.name, year });
      // a Bola d'Ouro já tem a cerimónia da gala; os outros prémios têm o ecrã de troféu normal
      if (!(k === 'bola' && inGala)) (state.celebrations = state.celebrations || []).push({ kicker: 'Parabéns!', title: `Venceste a ${a.name}`, sub: `${a.desc} · ${seasonLabel(year)}`, icon: a.icon });
      p.reputation = clamp(p.reputation + a.rep, 0, 100);
      userLines.push(`${a.icon} ${a.name}`);
      inbox(state, `${a.icon} Venceste a ${a.name}!`,
        `Parabéns! Foste distinguido com a **${a.name}** (${a.desc.toLowerCase()}) na época ${seasonLabel(year)}. A tua reputação sobe **+${a.rep}**.`,
        'info', null, 'Gala dos Prémios GoalForge');
    }
  }
  world.awardsHistory = [entry, ...(world.awardsHistory || [])].slice(0, 40);
  return userLines;
}
