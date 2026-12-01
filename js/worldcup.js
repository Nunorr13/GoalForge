// Mundial: evento especial. Previsões da imprensa (favoritos, surpresas, melhor marcador e revelação).
import { getTeam } from './data/nations.js';
import { teamRating } from './comps.js';
import { addNews } from './news.js';
import { ovr } from './player.js';
import { shuffle } from './utils.js';

export const isWorldCupActive = (world) => Object.values(world?.comps || {}).some((c) => c.worldCup && !c.done);

export function worldCupPreview(state, comp) {
  const world = state.world;
  const p = state.player;
  const nat = `nat_${p.nation}`;
  const ranked = [...comp.teams].sort((a, b) => teamRating(world, b) - teamRating(world, a));
  const favorites = ranked.slice(0, 3);
  const darkHorses = shuffle(ranked.slice(8, 20)).slice(0, 2);
  const playersOf = (id) => (world.squads?.[id] || []).map((pl) => ({ ...pl, teamId: id }));
  const all = comp.teams.flatMap(playersOf);
  const me = comp.teams.includes(nat) && state.summerCalled ? { name: p.name, teamId: nat, ovr: ovr(p), age: p.age, pos: p.position, me: true, gw: p.position === 'PL' ? 0.3 : p.position === 'EXT' ? 0.15 : 0.08 } : null;
  const scorers = [...all.filter((x) => x.pos === 'PL' || x.pos === 'EXT'), ...(me ? [me] : [])];
  const topScorer = scorers.sort((a, b) => (b.ovr + (b.gw || 0) * 20 + teamRating(world, b.teamId) / 10) - (a.ovr + (a.gw || 0) * 20 + teamRating(world, a.teamId) / 10))[0] || null;
  const young = [...all, ...(me ? [me] : [])].filter((x) => x.age <= 21);
  const revelation = young.sort((a, b) => b.ovr - a.ovr)[0] || null;
  const pick = (x) => (x ? { name: x.name, teamId: x.teamId, me: !!x.me } : null);
  return { year: comp.year, favorites, darkHorses, topScorer: pick(topScorer), revelation: pick(revelation), myTeam: comp.teams.includes(nat) ? nat : null };
}

// Notícia com as previsões (também aparece em pop-up)
export function worldCupNews(state, pv) {
  const n = (id) => getTeam(id)?.name || id;
  addNews(state, 'resultado', `🌍 Mundial ${pv.year}: as previsões da imprensa`,
    `Favoritos: **${pv.favorites.map(n).join('**, **')}**. Atenção às surpresas: **${pv.darkHorses.map(n).join('** e **')}**.\n\nPara melhor marcador, os jornalistas apostam em **${pv.topScorer?.name || '?'}** (${n(pv.topScorer?.teamId)}). Revelação: **${pv.revelation?.name || '?'}** (${n(pv.revelation?.teamId)}).`);
}
