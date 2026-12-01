// Competições além das ligas: taças nacionais, competições europeias e seleções.
// Cada competição vive em world.comps[id] com grupos (tabela) e/ou eliminatórias (rounds).
// Os jogos acontecem em semanas fixas do calendário; o jogo do utilizador é jogado com momentos decisivos.
import { leagueById, B_PARENT, GUEST_CLUBS } from './data/leagues.js';
import { NAT_TEAMS, UEFA_TEAMS, natId, getTeam, isNational } from './data/nations.js';
import { NATIONS } from './data/content.js';
import { buildFixtures, simScore, standings } from './season.js';
import { recordGame } from './stats.js';
import { shuffle, chance, pick } from './utils.js';

export const CUP_DEFS = [
  { id: 'cup_pt', name: 'Taça Lusa', flag: '🇵🇹', leagues: ['pt1', 'pt2', 'pt3'] },
  { id: 'cup_eng', name: 'Taça Britânica', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', leagues: ['eng', 'eng2'] },
  { id: 'cup_esp', name: 'Taça Espanhola', flag: '🇪🇸', leagues: ['esp', 'esp2'] },
  { id: 'cup_ita', name: 'Taça Italiana', flag: '🇮🇹', leagues: ['ita', 'ita2'] },
  { id: 'cup_ger', name: 'Taça Alemã', flag: '🇩🇪', leagues: ['ger', 'ger2'] },
  { id: 'cup_fra', name: 'Taça Francesa', flag: '🇫🇷', leagues: ['fra'] },
  { id: 'cup_ned', name: 'Taça Holandesa', flag: '🇳🇱', leagues: ['ned'] },
  { id: 'cup_bel', name: 'Taça Belga', flag: '🇧🇪', leagues: ['bel'] },
  { id: 'cup_bra', name: 'Taça do Brasil', flag: '🇧🇷', leagues: ['bra', 'bra2'] },
  { id: 'cup_arg', name: 'Taça Argentina', flag: '🇦🇷', leagues: ['arg'] },
  { id: 'cup_sco', name: 'Taça Escocesa', flag: '🏴', leagues: ['sco'] },
  { id: 'cup_sui', name: 'Taça Suíça', flag: '🇨🇭', leagues: ['sui'] },
  { id: 'cup_cze', name: 'Taça Checa', flag: '🇨🇿', leagues: ['cze'] },
  { id: 'cup_den', name: 'Taça Dinamarquesa', flag: '🇩🇰', leagues: ['den'] },
  { id: 'cup_pol', name: 'Taça Polaca', flag: '🇵🇱', leagues: ['pol'] },
  { id: 'cup_irl', name: 'Taça Irlandesa', flag: '🇮🇪', leagues: ['irl'] },
  { id: 'cup_usa', name: 'Taça dos Estados Unidos', flag: '🇺🇸', leagues: ['usa'] },
  { id: 'cup_tur', name: 'Taça Turca', flag: '🇹🇷', leagues: ['tur'] },
  { id: 'cup_gre', name: 'Taça Grega', flag: '🇬🇷', leagues: ['gre'] },
  { id: 'cup_nor', name: 'Taça Norueguesa', flag: '🇳🇴', leagues: ['nor'] },
  { id: 'cup_swe', name: 'Taça Sueca', flag: '🇸🇪', leagues: ['swe'] },
  { id: 'cup_mex', name: 'Taça Mexicana', flag: '🇲🇽', leagues: ['mex'] },
  { id: 'cup_col', name: 'Taça Colombiana', flag: '🇨🇴', leagues: ['col'] },
  { id: 'cup_can', name: 'Taça Canadiana', flag: '🇨🇦', leagues: ['can'] },
  { id: 'cup_cro', name: 'Taça Croata', flag: '🇭🇷', leagues: ['cro'] },
  { id: 'cup_chi', name: 'Taça Chilena', flag: '🇨🇱', leagues: ['chi'] },
  { id: 'cup_ecu', name: 'Taça Equatoriana', flag: '🇪🇨', leagues: ['ecu'] },
  { id: 'cup_aut', name: 'Taça Austríaca', flag: '🇦🇹', leagues: ['aut'] },
  { id: 'cup_cyp', name: 'Taça Cipriota', flag: '🇨🇾', leagues: ['cyp'] },
  { id: 'cup_ukr', name: 'Taça Ucraniana', flag: '🇺🇦', leagues: ['ukr'] },
  { id: 'cup_srb', name: 'Taça Sérvia', flag: '🇷🇸', leagues: ['srb'] },
  { id: 'cup_isr', name: 'Taça Israelita', flag: '🇮🇱', leagues: ['isr'] },
  { id: 'cup_hun', name: 'Taça Húngara', flag: '🇭🇺', leagues: ['hun'] },
  { id: 'cup_rou', name: 'Taça Romena', flag: '🇷🇴', leagues: ['rou'] },
  { id: 'cup_svk', name: 'Taça Eslovaca', flag: '🇸🇰', leagues: ['svk'] },
  { id: 'cup_svn', name: 'Taça Eslovena', flag: '🇸🇮', leagues: ['svn'] },
  { id: 'cup_bul', name: 'Taça Búlgara', flag: '🇧🇬', leagues: ['bul'] },
  { id: 'cup_aze', name: 'Taça Azeri', flag: '🇦🇿', leagues: ['aze'] },
  { id: 'cup_kaz', name: 'Taça Cazaque', flag: '🇰🇿', leagues: ['kaz'] },
  { id: 'cup_rus', name: 'Taça Russa', flag: '🇷🇺', leagues: ['rus'] },
  { id: 'cup_blr', name: 'Taça Bielorrussa', flag: '🇧🇾', leagues: ['blr'] },
  { id: 'cup_mda', name: 'Taça Moldava', flag: '🇲🇩', leagues: ['mda'] },
  { id: 'cup_bih', name: 'Taça Bósnia', flag: '🇧🇦', leagues: ['bih'] },
  { id: 'cup_mne', name: 'Taça Montenegrina', flag: '🇲🇪', leagues: ['mne'] },
  { id: 'cup_mkd', name: 'Taça Macedónia', flag: '🇲🇰', leagues: ['mkd'] },
  { id: 'cup_alb', name: 'Taça Albanesa', flag: '🇦🇱', leagues: ['alb'] },
  { id: 'cup_kos', name: 'Taça Kosovar', flag: '🇽🇰', leagues: ['kos'] },
  { id: 'cup_geo', name: 'Taça Georgiana', flag: '🇬🇪', leagues: ['geo'] },
  { id: 'cup_arm', name: 'Taça Arménia', flag: '🇦🇲', leagues: ['arm'] },
  { id: 'cup_fin', name: 'Taça Finlandesa', flag: '🇫🇮', leagues: ['fin'] },
  { id: 'cup_isl', name: 'Taça Islandesa', flag: '🇮🇸', leagues: ['isl'] },
  { id: 'cup_fro', name: 'Taça Feroesa', flag: '🇫🇴', leagues: ['fro'] },
  { id: 'cup_wal', name: 'Taça Galesa', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', leagues: ['wal'] },
  { id: 'cup_nir', name: 'Taça Norte-Irlandesa', flag: '🇬🇧', leagues: ['nir'] },
  { id: 'cup_lva', name: 'Taça Letã', flag: '🇱🇻', leagues: ['lva'] },
  { id: 'cup_ltu', name: 'Taça Lituana', flag: '🇱🇹', leagues: ['ltu'] },
  { id: 'cup_est', name: 'Taça Estónia', flag: '🇪🇪', leagues: ['est'] },
  { id: 'cup_lux', name: 'Taça Luxemburguesa', flag: '🇱🇺', leagues: ['lux'] },
  { id: 'cup_mlt', name: 'Taça Maltesa', flag: '🇲🇹', leagues: ['mlt'] },
  { id: 'cup_and', name: 'Taça Andorrana', flag: '🇦🇩', leagues: ['and'] },
  { id: 'cup_smr', name: 'Taça São-Marinhense', flag: '🇸🇲', leagues: ['smr'] },
  { id: 'cup_gib', name: 'Taça de Gibraltar', flag: '🇬🇮', leagues: ['gib'] },
  { id: 'cup_uru', name: 'Taça Uruguaia', flag: '🇺🇾', leagues: ['uru'] },
  { id: 'cup_par', name: 'Taça Paraguaia', flag: '🇵🇾', leagues: ['par'] },
  { id: 'cup_per', name: 'Taça Peruana', flag: '🇵🇪', leagues: ['per'] },
  { id: 'cup_bol', name: 'Taça Boliviana', flag: '🇧🇴', leagues: ['bol'] },
  { id: 'cup_ven', name: 'Taça Venezuelana', flag: '🇻🇪', leagues: ['ven'] },
];

// Supertaças: 1.º jogo da época, campeão da liga x vencedor da taça (se for o mesmo, joga o finalista vencido da taça)
export const SUPER_DEFS = CUP_DEFS.map((c) => ({ id: c.id.replace('cup_', 'sup_'), cupId: c.id, name: c.name.replace('Taça', 'Supertaça'), flag: c.flag, league: c.leagues[0] }));

// Competições continentais (região: eu = Europa, sa = América do Sul, na = América do Norte).
// Europa: formato atual (36 equipas numa fase de liga de 8 jornadas; 1.º-8.º direto aos oitavos, 9.º-24.º play-off,
// 25.º-36.º eliminados), eliminatórias a duas mãos e final num jogo só.
// Libertadores: 32 equipas (8 grupos), oitavos/quartos/meias a duas mãos. CONCACAF: 16 equipas, quartos e meias a duas mãos.
export const EURO_KO_2LEGS = [[16, 19], [21, 22], [24, 25], 29];
export const CONT_KO_2LEGS = [[21, 22], [24, 25], 29];
export const LEAGUE_PHASE_WEEKS = [1, 3, 5, 7, 10, 12, 14, 15];
export const LEAGUE_PHASE_KO = [[16, 19], [21, 22], [24, 25], [27, 28], 29]; // play-off, oitavos, quartos, meias, final
// Formato atual: entradas diretas (alloc) + pré-eliminatórias (qual) jogadas no verão (simuladas) para completar as 36 vagas.
//  eu1: caminho dos campeões (campeões das ligas sem entrada direta) e caminho das ligas; quem perde desce para a eu2, e daí para a eu3.
//  sa1 (Libertadores): 28 diretos + 4 das fases prévias (os eliminados vão para a Sul-Americana).
//  sa2 (Sul-Americana): 1.º de cada grupo direto aos oitavos; os 2.º jogam um play-off contra os 3.º da Libertadores.
// A Liga Russa não tem vagas (seleções e clubes russos estão suspensos pela UEFA).
export const EU_TOP = ['eng', 'esp', 'ita', 'ger', 'fra', 'pt1', 'ned', 'bel', 'tur', 'cze', 'sco', 'aut', 'sui', 'gre', 'den', 'nor', 'pol', 'cro', 'swe', 'srb', 'ukr', 'isr', 'cyp', 'hun', 'rou', 'svk', 'bul', 'aze', 'svn', 'kaz', 'irl', 'blr', 'mda', 'bih', 'fin', 'geo', 'arm', 'isl', 'lva', 'alb', 'kos', 'mkd', 'mne', 'ltu', 'est', 'fro', 'nir', 'lux', 'mlt', 'wal', 'and', 'gib', 'smr'];
export const SA_TOP = ['bra', 'arg', 'uru', 'col', 'par', 'chi', 'ecu', 'per', 'bol', 'ven'];
export const EURO_DEFS = [
  { id: 'eu1', region: 'eu', format: 'league', name: 'Liga Elite Europeia', icon: '⭐', tier: 1, repBase: 70, alloc: { eng: 5, esp: 5, ita: 4, ger: 4, fra: 3, pt1: 2, ned: 2, bel: 1, tur: 1, cze: 1, sco: 1 },
    qual: [{ name: 'Caminho dos campeões', slots: 5, champions: true }, { name: 'Caminho das ligas', slots: 2, from: { pt1: 1, ned: 1, bel: 1, tur: 1, sco: 1, cze: 1, aut: 1, sui: 1, gre: 1, den: 1 } }] },
  { id: 'eu2', region: 'eu', format: 'league', name: 'Taça da Europa', icon: '🟠', tier: 2, repBase: 58, alloc: { eng: 2, esp: 2, ita: 2, ger: 2, fra: 2, pt1: 1, ned: 1, bel: 1, tur: 1, sco: 1, cze: 1, aut: 1, sui: 1, gre: 1, den: 1, nor: 1, pol: 1, swe: 1, cro: 1 },
    qual: [{ name: 'Pré-eliminatórias', slots: 17, losersOf: 'eu1', from: { nor: 1, pol: 1, cro: 1, srb: 1, ukr: 1, isr: 1, cyp: 1, hun: 1, rou: 1, svk: 1 } }] },
  { id: 'eu3', region: 'eu', format: 'league', name: 'Troféu Continental', icon: '🟢', tier: 3, repBase: 50, alloc: { eng: 1, esp: 1, ita: 1, ger: 1, fra: 1, pt1: 1, ned: 1, bel: 1, tur: 1, sco: 1, gre: 1, cze: 1, den: 1, nor: 1, sui: 1, aut: 1 },
    qual: [{ name: 'Pré-eliminatórias', slots: 20, losersOf: 'eu2', runnersUp: true }] },
  { id: 'sa1', region: 'sa', name: 'Taça dos Libertadores', icon: '🏆', tier: 1, repBase: 60, koWeeks: EURO_KO_2LEGS, alloc: { bra: 6, arg: 5, uru: 3, par: 3, col: 3, chi: 2, ecu: 2, per: 2, bol: 1, ven: 1 },
    qual: [{ name: 'Fases prévias', slots: 4, from: { bra: 1, arg: 1, uru: 1, par: 1, col: 1, chi: 2, ecu: 2, per: 2, bol: 2, ven: 2 } }] },
  { id: 'sa2', region: 'sa', name: 'Taça Sul-Americana', icon: '🟡', tier: 2, repBase: 48, koWeeks: LEAGUE_PHASE_KO, playoffFrom: 'sa1', alloc: { bra: 6, arg: 6, uru: 2, par: 2, col: 2, chi: 2, ecu: 2, per: 2, bol: 2, ven: 2 },
    qual: [{ name: 'Eliminados da Libertadores', slots: 4, losersOf: 'sa1', direct: true }] },
  { id: 'na1', region: 'na', name: 'Taça dos Campeões da América do Norte', icon: '🦅', tier: 2, repBase: 50, koWeeks: CONT_KO_2LEGS, alloc: { mex: 7, usa: 6, can: 3 } },
];
export const REGION_LABEL = { eu: 'Competições europeias', sa: 'Competições sul-americanas', na: 'Competições norte-americanas' };

export const NAT_DEFS = {
  nat_league: { id: 'nat_league', name: 'Liga das Seleções', icon: '🛡️' },
  nat_qual: { id: 'nat_qual', name: 'Qualificação', icon: '🎟️' },
  nat_wc: { id: 'nat_wc', name: 'Mundial', icon: '🌍' },
  nat_finals: { id: 'nat_finals', name: 'Final Four da Liga das Seleções', icon: '🛡️' },
  nat_euro: { id: 'nat_euro', name: 'Campeonato Europeu', icon: '🇪🇺' },
  nat_friendly: { id: 'nat_friendly', name: 'Amigáveis internacionais', icon: '🤝' },
};

// Mundial de Clubes: de 4 em 4 anos (2029, 2033...), no verão, 32 clubes de todos os continentes
export const CLUB_WC_DEF = { id: 'club_wc', name: 'Mundial de Clubes', icon: '🌐', repBase: 72 };
export const isClubWcYear = (summerYear) => summerYear >= 2029 && (summerYear - 2029) % 4 === 0;
const CWC_QUOTA = { eu: 12, sa: 6, na: 5 };

export const COMING_SOON = [];

// Calendário das seleções (como na vida real):
//  - épocas que começam em ano par (2026/27, 2028/29...): Liga das Seleções; Final Four no verão seguinte (anos ímpares)
//  - épocas que começam em ano ímpar: qualificação; no verão seguinte há Europeu (2028, 2032...) ou Mundial (2030, 2034...)
export const summerKind = (summerYear) => (summerYear % 2 ? 'finals' : summerYear % 4 === 0 ? 'euro' : 'wc');
// Vagas no Mundial (32 seleções)
const WC_QUOTA = { UEFA: 13, CONMEBOL: 6, CONCACAF: 4, AFC: 5, CAF: 4 };

export const CUP_WEEKS = [3, 7, 12, 18, 23, 28];
export const EURO_GROUP_WEEKS = [2, 4, 6, 9, 11, 14];
export const EURO_KO_WEEKS = [20, 24, 29];
export const NAT_BREAK_WEEKS = [8, 17, 26];
const SUMMER = 100; // semanas "virtuais" do verão (torneios de seleções)

const ROUND_NAMES = { 64: 'Primeira eliminatória', 32: '1/16 de final', 16: 'Oitavos de final', 8: 'Quartos de final', 4: 'Meias-finais', 2: 'Final' };

export function teamRating(world, id) {
  return world.clubRating[id] ?? world.natRating?.[id] ?? NAT_TEAMS[id]?.baseRating ?? GUEST_CLUBS[id]?.baseRating ?? 70;
}

// Informação geral sobre qualquer competição (ligas incluídas)
export function compInfo(compId) {
  const lg = leagueById(compId);
  if (lg) return { id: compId, name: lg.name, kind: 'league', repBase: lg.repBase, icon: lg.flag };
  const cup = CUP_DEFS.find((c) => c.id === compId);
  if (cup) {
    const base = Math.max(...cup.leagues.map((l) => leagueById(l).repBase));
    return { id: compId, name: cup.name, kind: 'cup', repBase: base * 0.95, icon: cup.flag };
  }
  const sup = SUPER_DEFS.find((c) => c.id === compId);
  if (sup) return { id: compId, name: sup.name, kind: 'cup', repBase: leagueById(sup.league).repBase, icon: '🛡️' };
  const eu = EURO_DEFS.find((c) => c.id === compId);
  if (eu) return { id: compId, name: eu.name, kind: 'euro', repBase: eu.repBase, icon: eu.icon };
  if (compId === CLUB_WC_DEF.id) return { id: compId, name: CLUB_WC_DEF.name, kind: 'euro', repBase: CLUB_WC_DEF.repBase, icon: CLUB_WC_DEF.icon };
  const nat = NAT_DEFS[compId];
  if (nat) return { id: compId, name: nat.name, kind: 'national', repBase: compId === 'nat_friendly' ? 50 : 66, icon: nat.icon };
  return { id: compId, name: compId, kind: 'other', repBase: 40, icon: '🏆' };
}

// ---------- Criação ----------

function emptyRow() { return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; }

function makeGroups(teams, size, ratingOf) {
  const sorted = [...teams].sort((a, b) => ratingOf(b) - ratingOf(a));
  const nGroups = teams.length / size;
  const groups = Array.from({ length: nGroups }, (_, i) => ({ name: String.fromCharCode(65 + i), teams: [] }));
  for (let pot = 0; pot < size; pot++) {
    const potTeams = shuffle(sorted.slice(pot * nGroups, (pot + 1) * nGroups));
    potTeams.forEach((t, i) => groups[i].teams.push(t));
  }
  return groups;
}

function makeSuperCup(world, def) {
  const ls = world.lastSeason;
  const ratingOf = (id) => teamRating(world, id);
  let champ = ls?.tables?.[def.league]?.[0]?.id;
  let cupWinner = ls?.champions?.[def.cupId];
  if (!champ || !cupWinner) {
    // primeira época: os dois clubes mais fortes da liga principal
    const top = Object.keys(world.clubLeague).filter((id) => world.clubLeague[id] === def.league).sort((a, b) => ratingOf(b) - ratingOf(a));
    champ = champ || top[0];
    cupWinner = cupWinner && cupWinner !== champ ? cupWinner : top[1];
  }
  if (cupWinner === champ) cupWinner = ls?.runnersUp?.[def.cupId];
  if (!champ || !cupWinner || champ === cupWinner || !world.clubRating[champ] || !world.clubRating[cupWinner]) return null;
  return {
    id: def.id, name: def.name, type: 'cup', super: true, teams: [champ, cupWinner], waiting: [], roundWeeks: [0],
    rounds: [{ name: 'Final', size: 2, week: 0, ties: [{ h: champ, a: cupWinner }] }], champion: null,
  };
}

function makeCup(world, def) {
  const ratingOf = (id) => teamRating(world, id);
  // equipas B não jogam as taças nacionais
  const teams = Object.keys(world.clubLeague).filter((id) => def.leagues.includes(world.clubLeague[id]) && !B_PARENT[id]).sort((a, b) => ratingOf(b) - ratingOf(a));
  let N = 2;
  while (N < teams.length) N *= 2;
  const nRounds = Math.log2(N);
  const weeks = CUP_WEEKS.slice(Math.max(0, CUP_WEEKS.length - nRounds));
  const playing = 2 * (teams.length - N / 2);
  const byes = teams.slice(0, teams.length - playing);
  const first = shuffle(teams.slice(teams.length - playing));
  const ties = [];
  for (let i = 0; i < first.length; i += 2) ties.push({ h: first[i], a: first[i + 1] });
  return {
    id: def.id, name: def.name, type: 'cup', teams, waiting: byes, roundWeeks: weeks,
    rounds: [{ name: ROUND_NAMES[N] || 'Eliminatória', size: N, week: weeks[0], ties }],
    champion: null,
  };
}

// Apuramento europeu pela classificação da época anterior (ou pela força dos clubes no início)
function euroQualifiers(world) {
  const order = (lid) => {
    const last = world.lastStandings?.[lid];
    const current = Object.keys(world.clubLeague).filter((id) => world.clubLeague[id] === lid);
    const base = last ? last.filter((id) => world.clubLeague[id] === lid) : [];
    const rest = current.filter((id) => !base.includes(id)).sort((a, b) => teamRating(world, b) - teamRating(world, a));
    return [...base, ...rest];
  };
  const used = new Set();
  const out = {};
  const quals = {};
  const losers = {};
  const take = (lid, n) => { const picks = order(lid).filter((id) => !used.has(id) && !B_PARENT[id]).slice(0, n); picks.forEach((id) => used.add(id)); return picks; };
  // por ordem das competições: entradas diretas e depois as pré-eliminatórias (quem perde desce para a seguinte)
  for (const def of EURO_DEFS) {
    out[def.id] = [];
    for (const [lid, n] of Object.entries(def.alloc)) out[def.id].push(...take(lid, n));
    quals[def.id] = [];
    losers[def.id] = [];
    for (const q of def.qual || []) {
      let pool = [];
      if (q.losersOf) pool.push(...(losers[q.losersOf] || []));
      if (q.champions) {
        const top = def.region === 'sa' ? SA_TOP : EU_TOP;
        for (const lid of top) if (!def.alloc[lid]) pool.push(...take(lid, 1));
      }
      if (q.runnersUp) for (const lid of EU_TOP) if (!def.alloc[lid]) pool.push(...take(lid, 2));
      for (const [lid, n] of Object.entries(q.from || {})) pool.push(...take(lid, n));
      pool = [...new Set(pool)];
      const need = 36 - out[def.id].length;
      if (q.direct) {
        // vão diretos (os mais fortes) até completar as vagas da prova
        const sorted = pool.sort((a, b) => teamRating(world, b) - teamRating(world, a));
        out[def.id].push(...sorted.slice(0, q.slots));
        continue;
      }
      const slots = Math.min(q.slots, def.format === 'league' ? need : q.slots, pool.length);
      const r = runQualifying(world, pool, slots);
      out[def.id].push(...r.winners);
      losers[def.id].push(...r.losers);
      quals[def.id].push({ name: q.name, rounds: r.rounds });
    }
    // segurança: completa com os melhores ainda livres se faltar alguém (formato de 36 equipas)
    if (def.format === 'league' && out[def.id].length < 36) {
      const spare = (def.region === 'sa' ? SA_TOP : EU_TOP).flatMap((lid) => order(lid)).filter((id) => !used.has(id) && !out[def.id].includes(id));
      for (const id of spare.slice(0, 36 - out[def.id].length)) { used.add(id); out[def.id].push(id); }
    }
    if (def.format === 'league') out[def.id] = out[def.id].slice(0, 36);
  }
  out._quals = quals;
  return out;
}

// Pré-eliminatórias (simuladas, a duas mãos): emparelha os mais fortes com os mais fracos até sobrarem "slots" equipas
function runQualifying(world, pool, slots) {
  let alive = [...pool].sort((a, b) => teamRating(world, b) - teamRating(world, a));
  const losers = [];
  const rounds = [];
  let guard = 0;
  while (alive.length > slots && guard++ < 10) {
    const excess = alive.length - slots;
    const nTies = Math.min(excess, Math.floor(alive.length / 2));
    const playing = alive.slice(alive.length - nTies * 2);
    // sorteio: cabeças de série (metade mais forte) contra não cabeças de série
    const seeded = playing.slice(0, nTies), unseeded = shuffle(playing.slice(nTies));
    const ties = [];
    for (let i = 0; i < nTies; i++) {
      const h = unseeded[i], a = seeded[i]; // o cabeça de série joga a 2.ª mão em casa
      const rh = teamRating(world, h), ra = teamRating(world, a);
      const [g1h, g1a] = simScore(rh, ra);
      const [g2a, g2h] = simScore(ra, rh);
      const aggH = g1h + g2h, aggA = g1a + g2a;
      const winner = aggH > aggA ? h : aggA > aggH ? a : (chance(0.5 + (ra - rh) / 100) ? a : h);
      ties.push({ h, a, leg1: { gh: g1h, ga: g1a }, gh: aggH, ga: aggA, winner, pens: aggH === aggA, played: true });
      losers.push(winner === h ? a : h);
    }
    rounds.push({ name: `${rounds.length + 1}.ª pré-eliminatória`, ties });
    const out = new Set(ties.map((t) => (t.winner === t.h ? t.a : t.h)));
    alive = alive.filter((id) => !out.has(id));
  }
  return { winners: alive, losers, rounds };
}

// Fase de liga (formato europeu atual): uma tabela única, cada equipa joga 8 jogos contra adversários diferentes
function makeLeaguePhaseComp(world, def, teams) {
  const fixtures = buildFixtures(teams, 1).slice(0, LEAGUE_PHASE_WEEKS.length);
  const g = { name: 'Fase de liga', teams, table: Object.fromEntries(teams.map((t) => [t, emptyRow()])), fixtures, played: {} };
  return { id: def.id, name: def.name, type: 'euro', format: 'league', region: def.region, teams, groups: [g], groupWeeks: LEAGUE_PHASE_WEEKS, koWeeks: LEAGUE_PHASE_KO, rounds: [], seeds: [], champion: null };
}

function makeGroupComp(world, id, name, type, teams, groupSize, groupWeeks, koWeeks, extra = {}) {
  // segurança: só grupos completos (nº de equipas múltiplo do tamanho do grupo)
  teams = teams.slice(0, Math.floor(teams.length / groupSize) * groupSize);
  const groups = makeGroups(teams, groupSize, (t) => teamRating(world, t)).map((g) => {
    let fixtures = buildFixtures(g.teams);
    if (extra.singleRoundRobin) fixtures = fixtures.slice(0, g.teams.length - 1);
    return { ...g, table: Object.fromEntries(g.teams.map((t) => [t, emptyRow()])), fixtures, played: {} };
  });
  return { id, name, type, teams, groups, groupWeeks, koWeeks, rounds: [], champion: null, ...extra };
}

export function setupComps(world) {
  const comps = {};
  if (!world.natRating) world.natRating = Object.fromEntries(Object.values(NAT_TEAMS).map((t) => [t.id, t.baseRating]));
  for (const def of CUP_DEFS) comps[def.id] = makeCup(world, def);
  for (const def of SUPER_DEFS) { const sc = makeSuperCup(world, def); if (sc) comps[def.id] = sc; }
  const q = euroQualifiers(world);
  for (const def of EURO_DEFS) {
    comps[def.id] = def.format === 'league'
      ? makeLeaguePhaseComp(world, def, q[def.id])
      : makeGroupComp(world, def.id, def.name, 'euro', q[def.id], 4, EURO_GROUP_WEEKS, def.koWeeks || EURO_KO_2LEGS, { region: def.region, ...(def.playoffFrom ? { playoffFrom: def.playoffFrom } : {}) });
    if (q._quals[def.id]?.length) comps[def.id].qualifying = q._quals[def.id];
  }
  // Seleções (2 jogos por paragem): Liga das Seleções nas épocas de ano par, qualificação nas de ano ímpar
  const natWeeks = [NAT_BREAK_WEEKS[0], NAT_BREAK_WEEKS[0], NAT_BREAK_WEEKS[1], NAT_BREAK_WEEKS[1], NAT_BREAK_WEEKS[2], NAT_BREAK_WEEKS[2]];
  const byRating = (list) => [...list].sort((a, b) => teamRating(world, b.id) - teamRating(world, a.id)).map((t) => t.id);
  if (world.year % 2 === 0) {
    comps.nat_league = makeGroupComp(world, 'nat_league', NAT_DEFS.nat_league.name, 'natleague', byRating(UEFA_TEAMS).slice(0, 16), 4, natWeeks, [], { national: true });
  } else {
    const target = summerKind(world.year + 1) === 'euro' ? 'Europeu' : 'Mundial';
    comps.nat_qual = makeGroupComp(world, 'nat_qual', `Qualificação para o ${target} ${world.year + 1}`, 'natleague', byRating(UEFA_TEAMS).slice(0, 20), 4, natWeeks, [], { national: true });
  }
  comps.nat_friendly = { id: 'nat_friendly', name: NAT_DEFS.nat_friendly.name, type: 'friendly', teams: [], games: [], national: true };
  return comps;
}

// ---------- Jogos de uma semana ----------

// Lista os jogos da semana (não jogados) de uma competição
export function fixturesForWeek(comp, week) {
  const out = [];
  if (comp.groups && comp.groupWeeks) {
    comp.groupWeeks.forEach((w, md) => {
      if (w !== week) return;
      comp.groups.forEach((g, gi) => {
        for (const [h, a] of g.fixtures[md] || []) {
          const key = `${md}:${h}:${a}`;
          if (!g.played[key]) out.push({ compId: comp.id, kind: 'group', gi, md, key, h, a, roundName: comp.format === 'league' ? `Fase de liga · Jornada ${md + 1}` : `Grupo ${g.name} · Jornada ${md + 1}` });
        }
      });
    });
  }
  (comp.rounds || []).forEach((r, ri) => {
    if (r.legs === 2) {
      // eliminatória a duas mãos: 1.ª mão em casa de t.h, 2.ª em casa de t.a; decide-se no agregado (empate = penáltis)
      r.ties.forEach((t, ti) => {
        if (week === r.week && !t.leg1) out.push({ compId: comp.id, kind: 'ko', leg: 1, ri, ti, h: t.h, a: t.a, roundName: `${r.name} · 1.ª mão`, knockout: false });
        else if (week === r.week2 && t.leg1 && !t.played) out.push({ compId: comp.id, kind: 'ko', leg: 2, ri, ti, h: t.a, a: t.h, roundName: `${r.name} · 2.ª mão (1.ª mão: ${t.leg1.gh}-${t.leg1.ga})`, knockout: true });
      });
      return;
    }
    if (r.week !== week) return;
    r.ties.forEach((t, ti) => {
      if (!t.played) out.push({ compId: comp.id, kind: 'ko', ri, ti, h: t.h, a: t.a, roundName: r.name, neutral: r.name === 'Final' || !!comp.neutral, knockout: true });
    });
  });
  return out;
}

// Resultado de um jogo (simulado ou do utilizador). Em eliminatórias, empate decide-se nos penáltis.
export function recordFixture(world, f, gh, ga, pensWinner = null) {
  const comp = world.comps[f.compId];
  if (f.kind === 'group') {
    const g = comp.groups[f.gi];
    g.played[f.key] = { gh, ga };
    const th = g.table[f.h], ta = g.table[f.a];
    th.p++; ta.p++; th.gf += gh; th.ga += ga; ta.gf += ga; ta.ga += gh;
    if (gh > ga) { th.w++; th.pts += 3; ta.l++; } else if (gh < ga) { ta.w++; ta.pts += 3; th.l++; } else { th.d++; ta.d++; th.pts++; ta.pts++; }
    return null;
  }
  if (f.kind === 'ko') {
    const t = comp.rounds[f.ri].ties[f.ti];
    if (f.leg === 1) { t.leg1 = { gh, ga }; return null; }
    let aggH = gh, aggA = ga; // golos de t.h e t.a no total
    if (f.leg === 2) { t.leg2 = { gh, ga }; aggH = t.leg1.gh + ga; aggA = t.leg1.ga + gh; }
    t.gh = aggH; t.ga = aggA; t.played = true;
    if (aggH === aggA) {
      // penáltis: no jogo a duas mãos a equipa da casa da 2.ª mão é t.a
      const ph = 0.5 + (teamRating(world, t.h) - teamRating(world, t.a)) / 100;
      t.winner = pensWinner && (pensWinner === t.h || pensWinner === t.a) ? pensWinner : chance(ph) ? t.h : t.a;
      t.pens = true;
    } else t.winner = aggH > aggA ? t.h : t.a;
    return t;
  }
  if (f.kind === 'friendly') {
    comp.games.push({ h: f.h, a: f.a, gh, ga });
  }
  return null;
}

function simulateFixture(world, f) {
  const rh = teamRating(world, f.h), ra = teamRating(world, f.a);
  const [gh, ga] = f.neutral ? simScore(rh - 2, ra) : simScore(rh, ra);
  recordFixture(world, f, gh, ga);
  recordGame(world, f.compId, f.h, f.a, gh, ga);
}

export const groupStandings = (g) => standings({ table: g.table });

// Depois de uma ronda terminar, sorteia a seguinte
function advance(world, comp) {
  if (comp.champion) return;
  // fim da fase de grupos -> eliminatórias
  if (comp.groups && !comp.rounds.length) {
    const totalMd = comp.groups[0].fixtures.length;
    const allPlayed = comp.groups.every((g) => Object.keys(g.played).length >= g.fixtures.slice(0, totalMd).flat().length);
    if (!allPlayed) return;
    if (!comp.koWeeks || !comp.koWeeks.length) { // Liga das Seleções: só fase de grupos nesta época
      comp.groupWinners = comp.groups.map((g) => groupStandings(g)[0].id);
      comp.qualified = comp.groups.flatMap((g) => groupStandings(g).slice(0, 2).map((r) => r.id));
      comp.done = true;
      return;
    }
    if (comp.format === 'league') {
      // 1.º-8.º esperam nos oitavos; 9.º-24.º jogam o play-off (o mais bem classificado joga a 2.ª mão em casa)
      const st = groupStandings(comp.groups[0]).map((r) => r.id);
      comp.seeds = st.slice(0, 8);
      const ties = [];
      for (let i = 0; i < 8; i++) ties.push({ h: st[23 - i], a: st[8 + i] });
      comp.rounds.push(newRound('Play-off', ties, comp.koWeeks[0]));
      return;
    }
    const st = comp.groups.map((g) => groupStandings(g));
    if (comp.playoffFrom) {
      // 1.º lugar direto aos oitavos; 2.º lugar joga o play-off contra os 3.º classificados da outra prova
      const other = world.comps[comp.playoffFrom];
      const thirds = other?.groups ? other.groups.map((g) => groupStandings(g)[2]?.id).filter(Boolean) : [];
      const seconds = st.map((g) => g[1].id);
      comp.seeds = st.map((g) => g[0].id);
      if (thirds.length === seconds.length) {
        comp.teams = [...new Set([...comp.teams, ...thirds])];
        const ties = seconds.map((sec, i) => ({ h: thirds[(i + 1) % thirds.length], a: sec }));
        comp.rounds.push(newRound('Play-off', ties, comp.koWeeks[0]));
        return;
      }
      comp.seeds = null;
    }
    const ties = [];
    for (let i = 0; i < st.length; i += 2) {
      ties.push({ h: st[i][0].id, a: st[i + 1][1].id });
      ties.push({ h: st[i + 1][0].id, a: st[i][1].id });
    }
    comp.rounds.push(newRound(ROUND_NAMES[ties.length * 2], ties, comp.koWeeks[0]));
    return;
  }
  const last = comp.rounds[comp.rounds.length - 1];
  if (!last || !last.ties.every((t) => t.played)) return;
  const winners = last.ties.map((t) => t.winner);
  if (last.name === 'Final' || winners.length === 1 && !(comp.waiting && comp.waiting.length)) {
    comp.champion = winners[0];
    comp.done = true;
    return;
  }
  if ((comp.format === 'league' || comp.playoffFrom) && comp.seeds && last.name === 'Play-off') {
    // oitavos: cada um dos 8 primeiros recebe o vencedor de um play-off (1.º contra o vencedor do 16.º x 17.º, ...)
    const ties = comp.seeds.map((seed, i) => ({ h: winners[7 - i], a: seed }));
    comp.rounds.push(newRound(ROUND_NAMES[16], ties, comp.koWeeks[1]));
    return;
  }
  let next = [...winners, ...(comp.waiting || [])];
  comp.waiting = [];
  // nas competições com grupos, a ordem dos quartos já define o caminho; nas taças é sorteio
  if (comp.type === 'cup') next = shuffle(next);
  const ties = [];
  for (let i = 0; i < next.length; i += 2) ties.push({ h: next[i], a: next[i + 1] });
  const idx = comp.rounds.length;
  const week = comp.roundWeeks ? comp.roundWeeks[idx] : comp.koWeeks[idx];
  comp.rounds.push(newRound(ROUND_NAMES[ties.length * 2] || 'Eliminatória', ties, week ?? ((last.week2 ?? last.week) + 1)));
}

// Ronda a eliminar; week pode ser [1.ª mão, 2.ª mão] (a final é sempre jogo único)
function newRound(name, ties, week) {
  if (Array.isArray(week) && name !== 'Final') return { name, size: ties.length * 2, week: week[0], week2: week[1], legs: 2, ties };
  return { name, size: ties.length * 2, week: Array.isArray(week) ? week[1] : week, ties };
}

// Simula todos os jogos da semana que ainda não foram jogados (o do utilizador já foi registado)
export function simulateCompsWeek(world, week) {
  for (const comp of Object.values(world.comps || {})) {
    if (comp.type === 'friendly' || comp.done) continue;
    for (const f of fixturesForWeek(comp, week)) simulateFixture(world, f);
    advance(world, comp);
  }
}

// Fim de época: joga tudo o que falta (taças, Europa, Liga das Seleções)
export function finishComps(world) {
  for (const comp of Object.values(world.comps || {})) {
    if (comp.type === 'friendly' || comp.summer) continue;
    let guard = 0;
    while (!comp.done && guard++ < 40) {
      const weeks = new Set();
      (comp.groupWeeks || []).forEach((w) => weeks.add(w));
      (comp.rounds || []).forEach((r) => { weeks.add(r.week); if (r.week2 != null) weeks.add(r.week2); });
      let any = false;
      for (const w of [...weeks].sort((a, b) => a - b)) {
        const fs = fixturesForWeek(comp, w);
        if (fs.length) any = true;
        fs.forEach((f) => simulateFixture(world, f));
        advance(world, comp);
      }
      if (!any) advance(world, comp);
    }
  }
}

// ---------- Jogos do utilizador ----------

export function nationOf(state) {
  return natId(state.player.nation);
}

// Convocatória: depende do overall (passado por quem chama) e da reputação
export function calledUp(state, ovrValue, margin = 0) {
  const p = state.player;
  const nation = NATIONS.find((n) => n.id === p.nation);
  if (!nation || p.injury) return false;
  const threshold = nation.callup - margin - (p.reputation > 70 ? 2 : 0);
  return ovrValue >= threshold && p.reputation >= 40 - margin * 2;
}

// Jogos do utilizador esta semana, além do jogo da liga (taça, Europa, seleção)
export function userFixturesThisWeek(state, ovrValue) {
  const world = state.world;
  const club = state.player.contract.clubId;
  const week = world.week;
  const out = [];
  for (const comp of Object.values(world.comps || {})) {
    if (comp.national) continue;
    for (const f of fixturesForWeek(comp, week)) if (f.h === club || f.a === club) out.push({ ...f, teamId: club });
  }
  if (NAT_BREAK_WEEKS.includes(week)) {
    if (calledUp(state, ovrValue)) {
      const nat = nationOf(state);
      const nl = world.comps.nat_league || world.comps.nat_qual;
      const games = nl ? fixturesForWeek(nl, week).filter((f) => f.h === nat || f.a === nat) : [];
      if (games.length) games.forEach((f) => out.push({ ...f, teamId: nat, national: true }));
      else {
        // seleções fora da Liga das Seleções: 2 amigáveis contra adversários aleatórios
        const opps = shuffle(Object.keys(NAT_TEAMS).filter((id) => id !== nat)).slice(0, 2);
        opps.forEach((o, i) => out.push({ compId: 'nat_friendly', kind: 'friendly', h: i ? o : nat, a: i ? nat : o, teamId: nat, national: true, roundName: 'Jogo particular' }));
      }
    }
  }
  return out;
}

// ---------- Torneios de verão (seleções) ----------

// Ano de Europeu: 2028, 2032... (jogado no fim da época year/year+1 em que year % 4 === 3)
export const isEuroSummer = (yearEnded) => yearEnded % 4 === 3;

// Seleções apuradas: os 2 primeiros de cada grupo da qualificação (se houve) e o resto pela força
function qualifiedTeams(world, confed, n) {
  const pool = Object.values(NAT_TEAMS).filter((t) => t.confed === confed).sort((a, b) => teamRating(world, b.id) - teamRating(world, a.id)).map((t) => t.id);
  const direct = confed === 'UEFA' ? (world.lastQualified || []).filter((id) => pool.includes(id)) : [];
  return [...new Set([...direct, ...pool])].slice(0, n);
}

export function createSummer(world, yearEnded) {
  const year = yearEnded + 1;
  const kind = summerKind(year);
  if (kind === 'euro') {
    const teams = qualifiedTeams(world, 'UEFA', 16);
    const comp = makeGroupComp(world, 'nat_euro', `${NAT_DEFS.nat_euro.name} ${year}`, 'natsummer', teams, 4,
      [SUMMER, SUMMER + 1, SUMMER + 2], [SUMMER + 3, SUMMER + 4, SUMMER + 5], { singleRoundRobin: true, national: true, summer: true, neutral: true });
    comp.cur = SUMMER;
    return comp;
  }
  if (kind === 'wc') {
    // Mundial: 32 seleções de todas as confederações, 8 grupos, depois oitavos, quartos, meias e final
    const teams = Object.entries(WC_QUOTA).flatMap(([confed, n]) => qualifiedTeams(world, confed, n));
    const comp = makeGroupComp(world, 'nat_wc', `${NAT_DEFS.nat_wc.name} ${year}`, 'natsummer', teams, 4,
      [SUMMER, SUMMER + 1, SUMMER + 2], [SUMMER + 3, SUMMER + 4, SUMMER + 5, SUMMER + 6], { singleRoundRobin: true, national: true, summer: true, neutral: true, worldCup: true, year });
    comp.cur = SUMMER;
    return comp;
  }
  const winners = world.lastNatWinners || UEFA_TEAMS.slice(0, 4).map((t) => t.id);
  const order = shuffle(winners);
  return {
    id: 'nat_finals', name: NAT_DEFS.nat_finals.name, type: 'natsummer', national: true, summer: true, neutral: true,
    teams: order, roundWeeks: [SUMMER, SUMMER + 1], rounds: [{ name: 'Meias-finais', size: 4, week: SUMMER, ties: [{ h: order[0], a: order[1] }, { h: order[2], a: order[3] }] }],
    champion: null, cur: SUMMER,
  };
}

// Mundial de Clubes: campeões continentais dos últimos 4 anos + os melhores clubes (no máximo 2 por país),
// mais os convidados da Ásia, África e Oceânia
export function createClubWorldCup(world, year) {
  const hist = world.compHistory || {};
  const champs = (cid) => (hist[cid] || []).slice(-4).map((x) => x.top?.[0]).filter((id) => id && world.clubRating[id] != null);
  const teams = [];
  const perCountry = {};
  const add = (id) => {
    const lg = world.clubLeague[id];
    const country = leagueById(lg)?.country || lg;
    if (teams.includes(id) || (perCountry[country] || 0) >= 2) return false;
    perCountry[country] = (perCountry[country] || 0) + 1;
    teams.push(id);
    return true;
  };
  const best = (leagues) => Object.keys(world.clubLeague).filter((id) => leagues.includes(world.clubLeague[id]) && !B_PARENT[id]).sort((a, b) => teamRating(world, b) - teamRating(world, a));
  for (const [region, n] of Object.entries(CWC_QUOTA)) {
    const start = teams.length;
    const champIds = region === 'eu' ? champs('eu1') : region === 'sa' ? champs('sa1') : champs('na1');
    for (const id of champIds) if (teams.length - start < n) add(id);
    const leagues = region === 'eu' ? EU_TOP : region === 'sa' ? SA_TOP : ['mex', 'usa', 'can'];
    for (const id of best(leagues)) { if (teams.length - start >= n) break; add(id); }
  }
  teams.push(...Object.keys(GUEST_CLUBS));
  const comp = makeGroupComp(world, CLUB_WC_DEF.id, `${CLUB_WC_DEF.name} ${year}`, 'clubsummer', teams.slice(0, 32), 4,
    [SUMMER + 10, SUMMER + 11, SUMMER + 12], [SUMMER + 13, SUMMER + 14, SUMMER + 15, SUMMER + 16], { singleRoundRobin: true, summer: true, neutral: true, clubWorldCup: true, year });
  comp.cur = SUMMER + 10;
  return comp;
}

export function summerComp(world) {
  return Object.values(world.comps || {}).find((c) => c.summer && !c.done) || null;
}

export function summerUserFixture(state) {
  const comp = summerComp(state.world);
  if (!comp) return null;
  if (comp.clubWorldCup) {
    const club = state.player.contract?.clubId;
    if (!club || !comp.teams.includes(club)) return null;
    const f = fixturesForWeek(comp, comp.cur).find((x) => x.h === club || x.a === club);
    return f ? { ...f, teamId: club, summer: true } : null;
  }
  if (!state.summerCalled) return null;
  const nat = nationOf(state);
  const f = fixturesForWeek(comp, comp.cur).find((x) => x.h === nat || x.a === nat);
  return f ? { ...f, teamId: nat, national: true, summer: true } : null;
}

// Joga o resto da "jornada" de verão e avança
export function advanceSummer(world) {
  const comp = summerComp(world);
  if (!comp) return;
  for (const f of fixturesForWeek(comp, comp.cur)) simulateFixture(world, f);
  advance(world, comp);
  comp.cur += 1;
  // torneios de verão também ficam no histórico (contam para a época que acabou)
  if (comp.done && comp.champion && !comp.inHistory) {
    comp.inHistory = true;
    if (!world.compHistory) world.compHistory = {};
    const fin = comp.rounds?.[comp.rounds.length - 1]?.ties?.[0];
    const semi = comp.rounds?.[comp.rounds.length - 2];
    (world.compHistory[comp.id] = world.compHistory[comp.id] || []).push({ year: world.year - 1, top: [comp.champion, fin ? (fin.winner === fin.h ? fin.a : fin.h) : null], semis: semi && semi.ties.length === 2 ? semi.ties.map((t) => (t.winner === t.h ? t.a : t.h)) : [] });
  }
}

// onlyNational: termina só os torneios de seleções (o Mundial de Clubes fica para o utilizador jogar)
export function finishSummer(world, onlyNational = false) {
  let guard = 0;
  while (summerComp(world) && guard++ < 40) {
    if (onlyNational && summerComp(world).clubWorldCup) break;
    advanceSummer(world);
  }
}

// ---------- Ajuda para a interface ----------

export function allCompsFor(world) {
  return Object.values(world.comps || {});
}

export function teamName(id) {
  return getTeam(id)?.name || id;
}

export { isNational };
