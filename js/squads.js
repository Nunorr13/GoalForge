// Plantéis fictícios de cada clube. Os golos, assistências e jogos sem sofrer saem
// dos resultados reais simulados, por isso os melhores marcadores batem certo com a tabela.
import { pick, rand, chance } from './utils.js';

const NAMES = {
  pt: {
    first: ['João', 'Tiago', 'Diogo', 'André', 'Rúben', 'Rafael', 'Gonçalo', 'Pedro', 'Martim', 'Rodrigo', 'Francisco', 'Nuno', 'Bernardo', 'Vítor', 'Hélder', 'Fábio', 'Ricardo', 'Duarte', 'Simão', 'Tomás'],
    last: ['Silva', 'Costa', 'Ferreira', 'Pereira', 'Martins', 'Sousa', 'Gomes', 'Lopes', 'Marques', 'Almeida', 'Ribeiro', 'Pinto', 'Carvalho', 'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes', 'Vieira', 'Monteiro', 'Rocha', 'Neves', 'Tavares', 'Fonseca'],
  },
  en: {
    first: ['Jack', 'Harry', 'Oliver', 'George', 'Charlie', 'James', 'Mason', 'Kyle', 'Callum', 'Reece', 'Jordan', 'Ben', 'Luke', 'Tom', 'Aaron', 'Declan', 'Ollie', 'Jarrod', 'Danny', 'Ethan'],
    last: ['Walker', 'Hughes', 'Clarke', 'Bennett', 'Wright', 'Mitchell', 'Turner', 'Cooper', 'Ward', 'Morris', 'Barnes', 'Hayes', 'Fletcher', 'Pearson', 'Gibbs', 'Holloway', 'Ashworth', 'Kendall', 'Price', 'Doyle'],
  },
  es: {
    first: ['Pablo', 'Álvaro', 'Sergio', 'Iker', 'Adrián', 'Javier', 'Marcos', 'Unai', 'Hugo', 'Dani', 'Raúl', 'Carlos', 'Nico', 'Rubén', 'Óscar', 'Mikel', 'Aitor', 'Jorge', 'Fran', 'Íñigo'],
    last: ['García', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Romero', 'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Molina', 'Ortega', 'Castillo', 'Iglesias', 'Herrera', 'Prieto', 'Etxeberria'],
  },
  it: {
    first: ['Lorenzo', 'Matteo', 'Federico', 'Alessandro', 'Davide', 'Riccardo', 'Nicolò', 'Andrea', 'Giorgio', 'Simone', 'Marco', 'Gianluca', 'Tommaso', 'Leonardo', 'Filippo', 'Luca', 'Stefano', 'Pietro', 'Fabio', 'Daniele'],
    last: ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo', 'Lombardi', 'Moretti', 'Barbieri', 'Fontana', 'Ferri'],
  },
  de: {
    first: ['Lukas', 'Leon', 'Felix', 'Jonas', 'Maximilian', 'Niklas', 'Paul', 'Florian', 'Timo', 'Kai', 'Julian', 'Moritz', 'Jannik', 'Tobias', 'Dominik', 'Marvin', 'Lennart', 'Erik', 'Malte', 'Benedikt'],
    last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Becker', 'Hoffmann', 'Wagner', 'Koch', 'Richter', 'Klein', 'Wolf', 'Neumann', 'Schwarz', 'Braun', 'Krüger', 'Hartmann', 'Lange', 'Werner', 'Krause'],
  },
  fr: {
    first: ['Lucas', 'Hugo', 'Théo', 'Antoine', 'Mathis', 'Enzo', 'Kylian', 'Rayan', 'Bastien', 'Clément', 'Maxime', 'Yanis', 'Adrien', 'Florian', 'Romain', 'Moussa', 'Ibrahima', 'Benjamin', 'Nathan', 'Quentin'],
    last: ['Martin', 'Bernard', 'Dubois', 'Durand', 'Lefebvre', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Garcia', 'Roux', 'Fournier', 'Girard', 'Bonnet', 'Mercier', 'Blanc', 'Faure', 'Diallo', 'Camara', 'Traoré'],
  },
};
const LEAGUE_NAT = { pt1: 'pt', pt2: 'pt', eng: 'en', esp: 'es', ita: 'it', ger: 'de', fra: 'fr' };

// [posição, peso de golos, peso de assistências]
const TEMPLATE = [
  ['GR', 0, 0.01],
  ['PL', 0.3, 0.08], ['PL', 0.16, 0.06],
  ['EXT', 0.13, 0.16], ['EXT', 0.1, 0.14],
  ['MO', 0.1, 0.2], ['MC', 0.06, 0.14], ['MC', 0.04, 0.1],
  ['DC', 0.04, 0.02], ['DC', 0.03, 0.02], ['LAT', 0.02, 0.07], ['LAT', 0.02, 0.06],
];

function makeName(nat, used) {
  const pool = NAMES[nat] || NAMES.pt;
  for (let i = 0; i < 20; i++) {
    const n = `${pick(pool.first)} ${pick(pool.last)}`;
    if (!used.has(n)) { used.add(n); return n; }
  }
  return `${pick(pool.first)} ${pick(pool.last)} Jr.`;
}

function makeSquad(leagueId, used) {
  const nat = LEAGUE_NAT[leagueId] || 'pt';
  return TEMPLATE.map(([pos, gw, aw]) => ({
    name: makeName(chance(0.2) ? pick(Object.keys(NAMES)) : nat, used),
    pos, gw: gw * rand(0.7, 1.3), aw: aw * rand(0.7, 1.3), g: 0, a: 0, cs: 0,
  }));
}

export function ensureSquads(world) {
  if (world.squads) return;
  const used = new Set();
  world.squads = {};
  for (const id of Object.keys(world.clubRating)) world.squads[id] = makeSquad(world.clubLeague[id], used);
}

export function resetSquadStats(world) {
  if (!world.squads) return;
  for (const sq of Object.values(world.squads)) for (const pl of sq) { pl.g = 0; pl.a = 0; pl.cs = 0; }
}

function weighted(list, key, exclude) {
  const pool = list.filter((x) => x !== exclude && x[key] > 0);
  const total = pool.reduce((s, x) => s + x[key], 0);
  let r = Math.random() * total;
  for (const x of pool) { r -= x[key]; if (r <= 0) return x; }
  return pool[pool.length - 1];
}

export const keeper = (world, clubId) => world.squads?.[clubId]?.find((x) => x.pos === 'GR');

// Escolhe quem marca (para o relato do jogo)
export function pickScorer(world, clubId) {
  const sq = world.squads?.[clubId];
  return sq ? weighted(sq, 'gw') : null;
}

// Credita um golo: scorer = objeto do plantel (ou null se foi o jogador do utilizador)
export function creditGoal(world, clubId, scorer, { assistByUser = false, assistChance = 0.72 } = {}) {
  const sq = world.squads?.[clubId];
  if (!sq) return;
  if (scorer) scorer.g++;
  if (!assistByUser && chance(assistChance)) {
    const a = weighted(sq, 'aw', scorer);
    if (a) a.a++;
  }
}

// Jogos simulados (sem o utilizador)
export function creditSimMatch(world, h, a, gh, ga) {
  if (!world.squads) return;
  for (let i = 0; i < gh; i++) creditGoal(world, h, pickScorer(world, h));
  for (let i = 0; i < ga; i++) creditGoal(world, a, pickScorer(world, a));
  if (ga === 0) { const k = keeper(world, h); if (k) k.cs++; }
  if (gh === 0) { const k = keeper(world, a); if (k) k.cs++; }
}

export function findPlayer(world, clubId, name) {
  const clean = (name || '').replace(/\s*\(.*\)$/, '');
  return world.squads?.[clubId]?.find((x) => x.name === clean) || null;
}

// Transferência entre plantéis (usada pelas notícias): troca um jogador do vendedor com um do comprador
export function moveSquadPlayer(world, from, to) {
  const sf = world.squads?.[from], st = world.squads?.[to];
  if (!sf || !st) return null;
  const candidates = sf.filter((x) => x.pos !== 'GR');
  const pl = pick(candidates);
  const samePos = st.filter((x) => x.pos === pl.pos);
  const out = samePos.sort((x, y) => x.gw - y.gw)[0] || pick(st.filter((x) => x.pos !== 'GR'));
  sf[sf.indexOf(pl)] = out;
  st[st.indexOf(out)] = pl;
  return pl;
}

// Tabela de líderes de uma liga. Inclui o utilizador se jogar nessa liga.
export function leagueLeaders(state, leagueId, n = 10) {
  const w = state.world;
  const rows = [];
  for (const [clubId, sq] of Object.entries(w.squads || {})) {
    if (w.clubLeague[clubId] !== leagueId) continue;
    for (const pl of sq) rows.push({ name: pl.name, pos: pl.pos, clubId, g: pl.g, a: pl.a, cs: pl.cs });
  }
  const p = state.player;
  if (p && p.contract && w.clubLeague[p.contract.clubId] === leagueId) {
    rows.push({ name: p.name, pos: p.position, clubId: p.contract.clubId, g: p.season.goals, a: p.season.assists, cs: 0, me: true });
  }
  const top = (key, filter = () => true) => rows.filter((r) => filter(r) && r[key] > 0).sort((x, y) => y[key] - x[key] || (x.me ? -1 : 0)).slice(0, n);
  return { goals: top('g'), assists: top('a'), cleanSheets: top('cs', (r) => r.pos === 'GR') };
}
