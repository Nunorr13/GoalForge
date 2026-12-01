// Plantéis fictícios de clubes e seleções. Cada jogador tem id, posição, idade e qualidade (ovr).
// As estatísticas por competição estão em stats.js.
import { pick, rand, randInt, chance, clamp } from './utils.js';
import { NAT_TEAMS } from './data/nations.js';

const NAMES = {
  pt: {
    first: ['João', 'Tiago', 'Diogo', 'André', 'Rúben', 'Rafael', 'Gonçalo', 'Pedro', 'Martim', 'Rodrigo', 'Francisco', 'Nuno', 'Bernardo', 'Vítor', 'Hélder', 'Fábio', 'Ricardo', 'Duarte', 'Simão', 'Tomás', 'Gabriel', 'Lucas', 'Matheus', 'Caio', 'Thiago', 'Vinícius'],
    last: ['Silva', 'Costa', 'Ferreira', 'Pereira', 'Martins', 'Sousa', 'Gomes', 'Lopes', 'Marques', 'Almeida', 'Ribeiro', 'Pinto', 'Carvalho', 'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes', 'Vieira', 'Monteiro', 'Rocha', 'Neves', 'Tavares', 'Fonseca', 'Oliveira', 'Santos', 'Barbosa', 'Araújo'],
  },
  en: {
    first: ['Jack', 'Harry', 'Oliver', 'George', 'Charlie', 'James', 'Mason', 'Kyle', 'Callum', 'Reece', 'Jordan', 'Ben', 'Luke', 'Tom', 'Aaron', 'Declan', 'Ollie', 'Jarrod', 'Danny', 'Ethan', 'Scott', 'Ryan'],
    last: ['Walker', 'Hughes', 'Clarke', 'Bennett', 'Wright', 'Mitchell', 'Turner', 'Cooper', 'Ward', 'Morris', 'Barnes', 'Hayes', 'Fletcher', 'Pearson', 'Gibbs', 'Holloway', 'Ashworth', 'Kendall', 'Price', 'Doyle', 'McKenna', 'Fraser'],
  },
  es: {
    first: ['Pablo', 'Álvaro', 'Sergio', 'Iker', 'Adrián', 'Javier', 'Marcos', 'Unai', 'Hugo', 'Dani', 'Raúl', 'Carlos', 'Nico', 'Rubén', 'Óscar', 'Mikel', 'Aitor', 'Jorge', 'Fran', 'Íñigo', 'Facundo', 'Lautaro', 'Julián', 'Enzo'],
    last: ['García', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Romero', 'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Molina', 'Ortega', 'Castillo', 'Iglesias', 'Herrera', 'Prieto', 'Etxeberria', 'Acosta', 'Medina'],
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
    last: ['Martin', 'Bernard', 'Dubois', 'Durand', 'Lefebvre', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Garcia', 'Roux', 'Fournier', 'Girard', 'Bonnet', 'Mercier', 'Blanc', 'Faure', 'Diallo', 'Camara', 'Traoré', 'Peeters', 'Janssens'],
  },
  nl: {
    first: ['Daan', 'Sem', 'Bram', 'Thijs', 'Luuk', 'Jesse', 'Milan', 'Ruben', 'Stijn', 'Joey', 'Wout', 'Jurriën', 'Teun', 'Xavi', 'Quinten'],
    last: ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'Bos', 'Vos', 'Dekker', 'van Dijk', 'Hendriks'],
  },
  slav: {
    first: ['Luka', 'Ivan', 'Marko', 'Nikola', 'Josip', 'Mateusz', 'Jakub', 'Tomáš', 'Andriy', 'Dušan', 'Filip', 'Piotr', 'Ondřej', 'Mykola', 'Stefan'],
    last: ['Kovač', 'Petrović', 'Nowak', 'Horvat', 'Kowalski', 'Novák', 'Jovanović', 'Shevchuk', 'Babić', 'Wiśniewski', 'Dvořák', 'Bondarenko', 'Marković', 'Lewandowicz', 'Perić'],
  },
  nord: {
    first: ['Erik', 'Lars', 'Magnus', 'Oskar', 'Viktor', 'Emil', 'Kasper', 'Mathias', 'Sander', 'Jonas', 'Rasmus', 'Henrik', 'Alexander', 'Sigurd', 'Anton'],
    last: ['Hansen', 'Johansson', 'Nielsen', 'Larsen', 'Andersen', 'Lindqvist', 'Berg', 'Holm', 'Pedersen', 'Karlsson', 'Eriksen', 'Dahl', 'Lund', 'Nyström', 'Haugen'],
  },
  gr: {
    first: ['Giorgos', 'Kostas', 'Dimitris', 'Nikos', 'Giannis', 'Vasilis', 'Christos', 'Panagiotis', 'Thanasis', 'Stelios', 'Andreas', 'Manolis', 'Lefteris', 'Petros', 'Sotiris'],
    last: ['Papadopoulos', 'Pappas', 'Georgiou', 'Nikolaidis', 'Karagiannis', 'Vlachos', 'Oikonomou', 'Makris', 'Christodoulou', 'Alexiou', 'Stamatis', 'Konstantinou', 'Pavlidis', 'Tsimikas', 'Fountas'],
  },
  jp: {
    first: ['Takumi', 'Kaoru', 'Wataru', 'Daichi', 'Ritsu', 'Takefusa', 'Junya', 'Ko', 'Ayase', 'Hiroki', 'Kyogo', 'Yuto', 'Shogo', 'Reo', 'Daizen'],
    last: ['Minamino', 'Mitoma', 'Endo', 'Kamada', 'Doan', 'Kubo', 'Ito', 'Itakura', 'Ueda', 'Tomiyasu', 'Furuhashi', 'Nagatomo', 'Taniguchi', 'Hatate', 'Maeda'],
  },
  kr: {
    first: ['Heung-min', 'Min-jae', 'Kang-in', 'Hee-chan', 'Gue-sung', 'Woo-yeong', 'Jae-sung', 'Seung-ho', 'In-beom', 'Young-gwon', 'Hyeon-gyu', 'Jin-su', 'Seol', 'Ji-sung', 'Sang-ho'],
    last: ['Son', 'Kim', 'Lee', 'Hwang', 'Cho', 'Jeong', 'Paik', 'Hong', 'Park', 'Oh', 'Seol', 'Jung', 'Yang', 'Choi', 'Kwon'],
  },
  ar: {
    first: ['Achraf', 'Hakim', 'Youssef', 'Sofyan', 'Mohamed', 'Salem', 'Omar', 'Karim', 'Mehdi', 'Ayoub', 'Bilal', 'Hamza', 'Saud', 'Ali', 'Mahmoud'],
    last: ['Hakimi', 'Ziyech', 'En-Nesyri', 'Amrabat', 'Salah', 'Al-Dawsari', 'Marmoush', 'Taremi', 'Azmoun', 'Ounahi', 'Aguerd', 'Mazraoui', 'Al-Shehri', 'Trezeguet', 'Hegazi'],
  },
  hu: {
    first: ['Dominik', 'Bence', 'Ádám', 'Dániel', 'Roland', 'Barnabás', 'Milos', 'Zsolt', 'Péter', 'Attila', 'Kristóf', 'Gergő', 'Balázs', 'Márton', 'Levente'],
    last: ['Nagy', 'Szabó', 'Kovács', 'Tóth', 'Horváth', 'Varga', 'Kiss', 'Molnár', 'Németh', 'Farkas', 'Balogh', 'Papp', 'Szoboszlai', 'Lakatos', 'Fiola'],
  },
  ro: {
    first: ['Andrei', 'Alexandru', 'Ionuț', 'Răzvan', 'Florin', 'Vlad', 'Dennis', 'Nicolae', 'Darius', 'Radu', 'Cristian', 'Ianis', 'Mihai', 'Valentin', 'Bogdan'],
    last: ['Popescu', 'Ionescu', 'Stanciu', 'Marin', 'Dumitru', 'Rus', 'Drăgușin', 'Mitriță', 'Constantin', 'Munteanu', 'Coman', 'Hagi', 'Nedelcu', 'Tănase', 'Moldovan'],
  },
  il: {
    first: ['Eran', 'Dor', 'Omer', 'Manor', 'Liel', 'Oscar', 'Yonatan', 'Roy', 'Shon', 'Itay', 'Gabi', 'Eli', 'Tomer', 'Mohammad', 'Ofri'],
    last: ['Cohen', 'Levi', 'Peretz', 'Biton', 'Dabbur', 'Zahavi', 'Solomon', 'Glazer', 'Abada', 'Gloukh', 'Haziza', 'Turgeman', 'Mizrahi', 'Ben Shimon', 'Elhamed'],
  },
  cauc: {
    first: ['Giorgi', 'Levan', 'Khvicha', 'Otar', 'Henrikh', 'Tigran', 'Eduard', 'Vardan', 'Mahir', 'Emin', 'Ramil', 'Davit', 'Nika', 'Saba', 'Toral'],
    last: ['Beridze', 'Kvaratskhelia', 'Mikautadze', 'Kiteishvili', 'Mkhitaryan', 'Barseghyan', 'Spertsyan', 'Hovhannisyan', 'Mammadov', 'Aliyev', 'Huseynov', 'Lobjanidze', 'Chakvetadze', 'Zivzivadze', 'Sheydayev'],
  },
  kz: {
    first: ['Bauyrzhan', 'Islambek', 'Yerkebulan', 'Abat', 'Nurlan', 'Askhat', 'Dastan', 'Maksim', 'Temirlan', 'Ramazan', 'Serikzhan', 'Aybol', 'Olzhas', 'Arman', 'Didar'],
    last: ['Islamkhan', 'Kuat', 'Seydakhmet', 'Aymbetov', 'Zhaksylykov', 'Tagybergen', 'Samorodov', 'Muzhikov', 'Abiken', 'Zhukov', 'Bystrov', 'Orazov', 'Sadybekov', 'Kenzhebek', 'Valiullin'],
  },
  alb: {
    first: ['Armando', 'Elseid', 'Kristjan', 'Myrto', 'Amir', 'Arber', 'Vedat', 'Milot', 'Albian', 'Edon', 'Florent', 'Lirim', 'Arijanet', 'Ermir', 'Jasir'],
    last: ['Broja', 'Hysaj', 'Asllani', 'Uzuni', 'Rrahmani', 'Muriqi', 'Rashica', 'Hadergjonaj', 'Krasniqi', 'Berisha', 'Gashi', 'Hoxha', 'Zhegrova', 'Muslija', 'Lenjani'],
  },
  balt: {
    first: ['Raimonds', 'Kristers', 'Andris', 'Edgaras', 'Fedor', 'Gvidas', 'Karol', 'Mattias', 'Henri', 'Rauno', 'Armands', 'Paulius', 'Justas', 'Konstantin', 'Markus'],
    last: ['Krollis', 'Tobers', 'Uldriķis', 'Utkus', 'Černych', 'Gineitis', 'Mets', 'Käit', 'Anier', 'Sappinen', 'Saliste', 'Golubickas', 'Lasickas', 'Vassiljev', 'Ikaunieks'],
  },
  tr: {
    first: ['Emre', 'Burak', 'Arda', 'Kerem', 'Mert', 'Cengiz', 'Hakan', 'Ozan', 'Yusuf', 'Oğuz', 'Barış', 'Kaan', 'Berkay', 'Salih', 'Orkun'],
    last: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç'],
  },
};
const LEAGUE_NAT = { pt1: 'pt', pt2: 'pt', eng: 'en', eng2: 'en', esp: 'es', esp2: 'es', ita: 'it', ger: 'de', ger2: 'de', fra: 'fr', ned: 'nl', bel: 'fr', bra: 'pt', bra2: 'pt', arg: 'es', pt3: 'pt', sco: 'en', sui: 'de', cze: 'slav', den: 'nord', pol: 'slav', irl: 'en', usa: 'en', ita2: 'it', tur: 'tr', gre: 'gr', nor: 'nord', swe: 'nord', mex: 'es', col: 'es', can: 'en', cro: 'slav', chi: 'es', ecu: 'es', aut: 'de', cyp: 'gr', ukr: 'slav', srb: 'slav', isr: 'il', hun: 'hu', rou: 'ro', svk: 'slav', svn: 'slav', bul: 'slav', aze: 'cauc', kaz: 'kz', rus: 'slav', blr: 'slav', mda: 'ro', bih: 'slav', mne: 'slav', mkd: 'slav', alb: 'alb', kos: 'alb', geo: 'cauc', arm: 'cauc', fin: 'nord', isl: 'nord', fro: 'nord', wal: 'en', nir: 'en', lva: 'balt', ltu: 'balt', est: 'balt', lux: 'fr', mlt: 'it', and: 'es', smr: 'it', gib: 'en', uru: 'es', par: 'es', per: 'es', bol: 'es', ven: 'es' };

// [posição, peso de golos, peso de assistências, bónus de qualidade]
const TEMPLATE = [
  ['GR', 0, 0.01, 1],
  ['PL', 0.3, 0.08, 3], ['PL', 0.16, 0.06, 0],
  ['EXT', 0.13, 0.16, 2], ['EXT', 0.1, 0.14, 0],
  ['MO', 0.1, 0.2, 2], ['MC', 0.06, 0.14, 0], ['MC', 0.04, 0.1, -1],
  ['DC', 0.04, 0.02, 1], ['DC', 0.03, 0.02, -1], ['LAT', 0.02, 0.07, 0], ['LAT', 0.02, 0.06, -1],
];

let seq = 0;
const newId = (world) => { world.squadSeq = (world.squadSeq || 0) + 1; return `sp${world.squadSeq}`; };

function makeName(pool, used) {
  const p = NAMES[pool] || NAMES.pt;
  // nome simples; se já existir, apelido duplo (ex.: "João Silva Costa"); só em último caso um número
  const tries = [() => `${pick(p.first)} ${pick(p.last)}`, () => `${pick(p.first)} ${pick(p.last)} ${pick(p.last)}`, () => `${pick(p.first)} ${pick(p.first)} ${pick(p.last)}`];
  for (const make of tries) {
    for (let i = 0; i < 40; i++) {
      const n = make();
      if (!used.has(n) && !/\b(\w+) \1$/.test(n)) { used.add(n); return n; }
    }
  }
  return `${pick(p.first)} ${pick(p.last)} ${++seq}`;
}

function makePlayer(world, pool, used, slot, teamRating, young = false) {
  const [pos, gw, aw, qb] = slot;
  return {
    id: newId(world), name: makeName(pool, used), pos,
    gw: Math.round(gw * rand(0.8, 1.15) * 1000) / 1000, aw: Math.round(aw * rand(0.8, 1.2) * 1000) / 1000,
    age: young ? randInt(17, 20) : randInt(18, 33),
    ovr: Math.round(clamp(teamRating + qb + rand(-4, 4) - (young ? 6 : 0), 45, 95)),
  };
}

const teamRatingOf = (world, id) => world.clubRating[id] ?? NAT_TEAMS[id]?.baseRating ?? 70;

export function ensureSquads(world) {
  const used = new Set();
  if (!world.squads) world.squads = {};
  for (const sq of Object.values(world.squads)) for (const pl of sq) used.add(pl.name);
  const ensureTeam = (id, pool) => {
    if (!world.squads[id]) {
      world.squads[id] = TEMPLATE.map((slot) => makePlayer(world, chance(0.2) && !NAT_TEAMS[id] ? pick(Object.keys(NAMES)) : pool, used, slot, teamRatingOf(world, id)));
      return;
    }
    // gravações antigas: completar id, idade e qualidade
    world.squads[id].forEach((pl, i) => {
      if (!pl.id) pl.id = newId(world);
      if (pl.age == null) pl.age = randInt(18, 33);
      if (pl.ovr == null) pl.ovr = Math.round(teamRatingOf(world, id) + (TEMPLATE[i]?.[3] || 0) + rand(-4, 4));
    });
  };
  for (const id of Object.keys(world.clubRating)) ensureTeam(id, LEAGUE_NAT[world.clubLeague[id]] || 'pt');
  for (const t of Object.values(NAT_TEAMS)) ensureTeam(t.id, t.pool);
}

// Fim de época: envelhecer, evoluir/declinar e substituir quem se retira
export function ageSquads(world) {
  const used = new Set();
  for (const sq of Object.values(world.squads)) for (const pl of sq) used.add(pl.name);
  for (const [id, sq] of Object.entries(world.squads)) {
    const tr = teamRatingOf(world, id);
    sq.forEach((pl, i) => {
      pl.age++;
      if (pl.age <= 23) pl.ovr += randInt(1, 3);
      else if (pl.age >= 31) pl.ovr -= randInt(1, 3);
      pl.ovr = Math.round(clamp(pl.ovr + (tr - pl.ovr) * 0.15, 45, 95));
      if (pl.age >= 35 && chance(0.6)) {
        const pool = NAT_TEAMS[id]?.pool || LEAGUE_NAT[world.clubLeague[id]] || 'pt';
        sq[i] = makePlayer(world, pool, used, TEMPLATE[i] || TEMPLATE[6], tr, true);
      }
    });
  }
}

function weighted(list, key, exclude) {
  const pool = list.filter((x) => x !== exclude && x[key] > 0);
  const total = pool.reduce((s, x) => s + x[key], 0);
  let r = Math.random() * total;
  for (const x of pool) { r -= x[key]; if (r <= 0) return x; }
  return pool[pool.length - 1];
}

export const keeper = (world, teamId) => world.squads?.[teamId]?.find((x) => x.pos === 'GR');
export const pickScorer = (world, teamId) => { const sq = world.squads?.[teamId]; return sq ? weighted(sq, 'gw') : null; };
export const pickAssister = (world, teamId, exclude) => { const sq = world.squads?.[teamId]; return sq ? weighted(sq, 'aw', exclude) : null; };

export function findPlayer(world, teamId, name) {
  const clean = (name || '').replace(/\s*\(.*\)$/, '');
  return world.squads?.[teamId]?.find((x) => x.name === clean) || null;
}

// Transferência entre plantéis (usada pelas notícias): troca um jogador do vendedor com um do comprador
export function moveSquadPlayer(world, from, to) {
  const sf = world.squads?.[from], st = world.squads?.[to];
  if (!sf || !st) return null;
  const pl = pick(sf.filter((x) => x.pos !== 'GR'));
  const out = st.filter((x) => x.pos === pl.pos).sort((x, y) => x.gw - y.gw)[0] || pick(st.filter((x) => x.pos !== 'GR'));
  sf[sf.indexOf(pl)] = out;
  st[st.indexOf(out)] = pl;
  return pl;
}
