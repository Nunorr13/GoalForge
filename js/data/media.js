// Órgãos de comunicação social que fazem as entrevistas (nomes fictícios; os reais estão em nomes/nomes-reais.json, chave "media").
// kind: tv | radio | jornal. Escolhidos pelo país da liga onde o jogador joga.

export const MEDIA = [
  { id: 'pt_tv', name: 'Bola TV', kind: 'tv', color: '#e30613', country: 'Portugal' },
  { id: 'pt_rtp', name: 'RTV Desporto', kind: 'tv', color: '#0a7a2f', country: 'Portugal' },
  { id: 'pt_esfera', name: 'A Esfera', kind: 'jornal', color: '#c8102e', country: 'Portugal' },
  { id: 'pt_recorde', name: 'Recorde', kind: 'jornal', color: '#d6001c', country: 'Portugal' },
  { id: 'pt_lance', name: 'O Lance', kind: 'jornal', color: '#0047ab', country: 'Portugal' },
  { id: 'pt_radio', name: 'Rádio Golo', kind: 'radio', color: '#e0a800', country: 'Portugal' },
  { id: 'en_sky', name: 'Céu Sports', kind: 'tv', color: '#e10600', country: 'Inglaterra' },
  { id: 'en_bbc', name: 'BBF Sport', kind: 'tv', color: '#222222', country: 'Inglaterra' },
  { id: 'en_talk', name: 'TalkGolo', kind: 'radio', color: '#ff6600', country: 'Inglaterra' },
  { id: 'es_marca', name: 'Marcador', kind: 'jornal', color: '#c8102e', country: 'Espanha' },
  { id: 'es_as', name: 'Ás Diário', kind: 'jornal', color: '#b0001e', country: 'Espanha' },
  { id: 'es_cope', name: 'Cadeia Gol', kind: 'radio', color: '#0047ab', country: 'Espanha' },
  { id: 'es_movi', name: 'MoviGol', kind: 'tv', color: '#0b1a3a', country: 'Espanha' },
  { id: 'it_gazzetta', name: 'Gazeta Rosa', kind: 'jornal', color: '#e07aa5', country: 'Itália' },
  { id: 'it_sky', name: 'Céu Calcio', kind: 'tv', color: '#0047ab', country: 'Itália' },
  { id: 'it_dazn', name: 'DAZM', kind: 'tv', color: '#1a1a1a', country: 'Itália' },
  { id: 'de_kicker', name: 'Chutador', kind: 'jornal', color: '#c8102e', country: 'Alemanha' },
  { id: 'de_bild', name: 'Bilde', kind: 'jornal', color: '#e30613', country: 'Alemanha' },
  { id: 'fr_equipe', name: 'A Equipa', kind: 'jornal', color: '#d4a200', country: 'França' },
  { id: 'fr_canal', name: 'Canal Mais', kind: 'tv', color: '#1a1a1a', country: 'França' },
  { id: 'fr_rmc', name: 'RMC Golo', kind: 'radio', color: '#0047ab', country: 'França' },
  { id: 'br_globo', name: 'Globo Golo', kind: 'tv', color: '#0a7a2f', country: 'Brasil' },
  { id: 'br_espn', name: 'ESPM Brasil', kind: 'tv', color: '#c8102e', country: 'Brasil' },
  { id: 'br_lance', name: 'Lance Diário', kind: 'jornal', color: '#b0001e', country: 'Brasil' },
  { id: 'ar_ole', name: 'Olé Olé', kind: 'jornal', color: '#0a7a2f', country: 'Argentina' },
  { id: 'ar_tyc', name: 'TyC Desportos', kind: 'tv', color: '#0047ab', country: 'Argentina' },
  { id: 'nl_vi', name: 'Futebol Internacional', kind: 'jornal', color: '#f47920', country: 'Países Baixos' },
  { id: 'tr_fanatik', name: 'Fanático', kind: 'jornal', color: '#c8102e', country: 'Turquia' },
  { id: 'us_espn', name: 'ESPM', kind: 'tv', color: '#c8102e', country: 'Estados Unidos' },
  { id: 'us_apple', name: 'Maçã TV', kind: 'tv', color: '#1a1a1a', country: 'Estados Unidos' },
  { id: 'mx_tudn', name: 'TUD Golo', kind: 'tv', color: '#0a7a2f', country: 'México' },
  { id: 'mx_record', name: 'Récord MX', kind: 'jornal', color: '#c8102e', country: 'México' },
  { id: 'la_espn', name: 'ESPM América Latina', kind: 'tv', color: '#c8102e', country: 'América Latina' },
  { id: 'int_golo', name: 'Golo Global TV', kind: 'tv', color: '#0047ab', country: 'Internacional' },
  { id: 'int_radio', name: 'Rádio Mundo', kind: 'radio', color: '#5b2c83', country: 'Internacional' },
  { id: 'int_442', name: 'Quatro-Quatro-Dois', kind: 'jornal', color: '#111111', country: 'Internacional' },
];

// Países sem órgãos próprios usam os de um vizinho (ou os internacionais)
const FALLBACK = {
  Escócia: 'Inglaterra', Irlanda: 'Inglaterra', Canadá: 'Estados Unidos', Colômbia: 'América Latina', Chile: 'América Latina', Equador: 'América Latina',
  Bélgica: 'França', Suíça: 'Alemanha',
};

export const mediaById = (id) => MEDIA.find((m) => m.id === id) || MEDIA[MEDIA.length - 1];

export function mediaFor(country) {
  let list = MEDIA.filter((m) => m.country === country);
  if (!list.length && FALLBACK[country]) list = MEDIA.filter((m) => m.country === FALLBACK[country]);
  // de vez em quando é um órgão internacional
  if (!list.length || Math.random() < 0.15) list = [...list, ...MEDIA.filter((m) => m.country === 'Internacional')];
  return list[Math.floor(Math.random() * list.length)];
}

export const MEDIA_KIND = { tv: { icon: '📺', label: 'Televisão' }, radio: { icon: '📻', label: 'Rádio' }, jornal: { icon: '📰', label: 'Jornal' } };

const REPORTER_FIRST = ['Ana', 'Rita', 'Sofia', 'Marta', 'Inês', 'Joana', 'Carla', 'Paulo', 'Nuno', 'Rui', 'Hugo', 'Miguel', 'Laura', 'Clara', 'Tomás', 'Vera', 'Diana', 'Filipe', 'Sara', 'Bruno'];
const REPORTER_LAST = ['Martins', 'Sousa', 'Ferreira', 'Lopes', 'Gomes', 'Pinto', 'Ribeiro', 'Carvalho', 'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes', 'Vieira', 'Matos'];
export const reporterName = () => `${REPORTER_FIRST[Math.floor(Math.random() * REPORTER_FIRST.length)]} ${REPORTER_LAST[Math.floor(Math.random() * REPORTER_LAST.length)]}`;
