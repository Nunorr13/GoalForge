// Seleções nacionais (equipas para a Liga das Seleções, Campeonato Europeu e amigáveis).
// id = 'nat_' + código da nacionalidade do jogador (ver NATIONS em content.js).
import { CLUBS } from './leagues.js';

// [código, nome, sigla, rating, cor1, cor2, confederação, pool de nomes]
const RAW = [
  ['PT', 'Portugal', 'POR', 84, '#c8102e', '#0a7a2f', 'UEFA', 'pt'],
  ['ES', 'Espanha', 'ESP', 86, '#c60b1e', '#ffc400', 'UEFA', 'es'],
  ['FR', 'França', 'FRA', 86, '#1b3a8a', '#ffffff', 'UEFA', 'fr'],
  ['EN', 'Inglaterra', 'ING', 85, '#ffffff', '#1b3a8a', 'UEFA', 'en'],
  ['DE', 'Alemanha', 'ALE', 83, '#ffffff', '#111111', 'UEFA', 'de'],
  ['IT', 'Itália', 'ITA', 82, '#0055a4', '#ffffff', 'UEFA', 'it'],
  ['NL', 'Países Baixos', 'PBX', 82, '#f47920', '#ffffff', 'UEFA', 'nl'],
  ['BE', 'Bélgica', 'BEL', 81, '#c8102e', '#111111', 'UEFA', 'fr'],
  ['HR', 'Croácia', 'CRO', 79, '#ffffff', '#c8102e', 'UEFA', 'slav'],
  ['DK', 'Dinamarca', 'DIN', 78, '#c8102e', '#ffffff', 'UEFA', 'nord'],
  ['CH', 'Suíça', 'SUI', 78, '#c8102e', '#ffffff', 'UEFA', 'de'],
  ['NO', 'Noruega', 'NOR', 77, '#c8102e', '#1b3a8a', 'UEFA', 'nord'],
  ['TR', 'Turquia', 'TUR', 77, '#e30a17', '#ffffff', 'UEFA', 'tr'],
  ['AT', 'Áustria', 'AUT', 77, '#c8102e', '#ffffff', 'UEFA', 'de'],
  ['PL', 'Polónia', 'POL', 76, '#ffffff', '#c8102e', 'UEFA', 'slav'],
  ['RS', 'Sérvia', 'SER', 76, '#c8102e', '#1b3a8a', 'UEFA', 'slav'],
  ['SE', 'Suécia', 'SUE', 75, '#ffcd00', '#004b87', 'UEFA', 'nord'],
  ['CZ', 'Chéquia', 'CHE', 75, '#c8102e', '#ffffff', 'UEFA', 'slav'],
  ['UA', 'Ucrânia', 'UCR', 75, '#ffd500', '#005bbb', 'UEFA', 'slav'],
  ['SC', 'Escócia', 'ESC', 74, '#1b3a8a', '#ffffff', 'UEFA', 'en'],
  ['BR', 'Brasil', 'BRA', 85, '#ffdf00', '#009c3b', 'CONMEBOL', 'pt'],
  ['AR', 'Argentina', 'ARG', 86, '#75aadb', '#ffffff', 'CONMEBOL', 'es'],
  ['AO', 'Angola', 'ANG', 68, '#c8102e', '#111111', 'CAF', 'pt'],
  ['CV', 'Cabo Verde', 'CVE', 68, '#003893', '#ffffff', 'CAF', 'pt'],
  ['MZ', 'Moçambique', 'MOZ', 63, '#c8102e', '#009739', 'CAF', 'pt'],
  ['GW', 'Guiné-Bissau', 'GBI', 63, '#c8102e', '#fcd116', 'CAF', 'pt'],
];

export const NAT_TEAMS = {};
for (const [code, name, short, rating, c1, c2, confed, pool] of RAW) {
  const id = `nat_${code}`;
  NAT_TEAMS[id] = { id, code, name, short, baseRating: rating, c1, c2, confed, pool, national: true };
}

export const natId = (code) => `nat_${code}`;
export const UEFA_TEAMS = Object.values(NAT_TEAMS).filter((t) => t.confed === 'UEFA').sort((a, b) => b.baseRating - a.baseRating);

// Registo único de equipas (clubes + seleções) para nomes, emblemas e cores
export const getTeam = (id) => CLUBS[id] || NAT_TEAMS[id] || null;
export const isNational = (id) => !!NAT_TEAMS[id];
