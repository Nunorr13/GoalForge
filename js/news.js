// Notícias: transferências do mundo, rumores sobre ti, dérbis, resultados, promoções da loja.
import { CLUBS, LEAGUES, leagueById } from './data/leagues.js';
import { TEAMMATE_NAMES, BRANDS } from './data/content.js';
import { moveSquadPlayer } from './squads.js';
import { getTeam } from './data/nations.js';
import { standings, findFixture, seasonLabel } from './season.js';
import { uid, pick, chance, rand, money } from './utils.js';

export const NEWS_TYPES = {
  jogador: { icon: '⭐', label: 'Sobre ti' },
  rumor: { icon: '🗣️', label: 'Rumores' },
  transferencia: { icon: '🔁', label: 'Transferências' },
  rivalidade: { icon: '🔥', label: 'Rivalidades' },
  resultado: { icon: '📊', label: 'Resultados' },
  promocao: { icon: '🏷️', label: 'Promoções' },
  anuncio: { icon: '📢', label: 'Publicidade' },
};

const FIRST = ['João', 'Tiago', 'Diogo', 'André', 'Bruno', 'Rafael', 'Lucas', 'Gonçalo', 'Pedro', 'Martim', 'Mateus', 'Rodrigo',
  'Leo', 'Marco', 'Kevin', 'Luca', 'Jonas', 'Erik', 'Hugo', 'Iván', 'Pablo', 'Samuel', 'Noah', 'Victor', 'Yuri', 'Adama', 'Kofi', 'Mehdi'];
const POS = ['avançado', 'extremo', 'médio', 'médio defensivo', 'defesa central', 'lateral', 'guarda-redes'];
const fakeName = () => `${pick(FIRST)} ${pick(TEAMMATE_NAMES)}`;
const POS_NAME = { GR: 'guarda-redes', PL: 'avançado', EXT: 'extremo', MO: 'médio ofensivo', MC: 'médio', DC: 'defesa central', LAT: 'lateral' };

// Pares de rivais (ids internos)
export const DERBIES = [
  ['benfica', 'sporting'], ['benfica', 'porto'], ['porto', 'sporting'], ['braga', 'vitoria'], ['benficab', 'sportingb'],
  ['mancity', 'manutd'], ['liverpool', 'everton'], ['arsenal', 'tottenham'], ['liverpool', 'manutd'], ['chelsea', 'arsenal'],
  ['realmadrid', 'atletico'], ['realmadrid', 'barcelona'], ['barcelona', 'espanyol'], ['betis', 'sevilla'], ['athletic', 'realsociedad'],
  ['inter', 'milan'], ['roma', 'lazio'], ['juventus', 'torino'], ['juventus', 'inter'], ['genoa', 'pisa'],
  ['dortmund', 'bayern'], ['hamburg', 'stpauli'], ['dortmund', 'gladbach'], ['psg', 'marseille'], ['lyon', 'marseille'], ['nice', 'monaco'],
  ['portob', 'benficab'], ['farense', 'portimonense'], ['varzim', 'leixoes'], ['belenenses', 'alcantara'], ['academica', 'leiria'],
  ['sheffutd', 'sheffwed'], ['southampton', 'portsmouth'], ['norwich', 'ipswich'], ['coventry', 'birmingham'], ['nurnberg', 'furth'], ['braunschweig', 'hannover'], ['schalke', 'bochum'],
  ['ajax', 'feyenoord'], ['ajax', 'psv'], ['feyenoord', 'sparta'], ['clubbrugge', 'cercle'], ['anderlecht', 'standard'], ['anderlecht', 'unionsg'],
  ['celtic', 'rangers'], ['hearts', 'hibernian'], ['dundee', 'dundeeutd'], ['basel', 'zurich'], ['zurich', 'grasshoppers'], ['youngboys', 'basel'],
  ['slavia', 'spartaprague'], ['copenhaga', 'brondby'], ['legia', 'lech'], ['lechia', 'arka'], ['gornik', 'gkskatowice'],
  ['shamrock', 'bohemiansirl'], ['shelbourne', 'bohemiansirl'], ['lafc', 'lagalaxy'], ['nycfc', 'nyrb'], ['seattle', 'portland'], ['orlando', 'miami'],
  ['flamengo', 'fluminense'], ['flamengo', 'vasco'], ['botafogo', 'flamengo'], ['corinthians', 'palmeiras'], ['saopaulo', 'corinthians'], ['gremio', 'internacional'],
  ['cruzeiro', 'atleticomg'], ['bahia', 'vitoriaba'], ['athleticopr', 'coritiba'], ['boca', 'river'], ['racingarg', 'independiente'], ['rosario', 'newells'],
  ['estudiantes', 'gimnasia'], ['talleres', 'belgrano'], ['sanlorenzo', 'huracan'],
  ['galatasaray', 'fenerbahce'], ['fenerbahce', 'besiktas'], ['galatasaray', 'besiktas'], ['olympiacos', 'panathinaikos'], ['aek', 'panathinaikos'], ['paok', 'aris'],
  ['rosenborg', 'molde'], ['valerenga', 'kfum'], ['aik', 'djurgarden'], ['hammarby', 'djurgarden'], ['goteborg', 'gais'], ['malmo', 'hacken'],
  ['clubamerica', 'chivas'], ['clubamerica', 'cruzazul'], ['monterrey', 'tigres'], ['chivas', 'atlas'], ['clubamerica', 'pumas'],
  ['rapid', 'austriawien'], ['salzburg', 'sturm'], ['sturm', 'gak'], ['apoel', 'omonia'], ['apollon', 'ael'], ['arislimassol', 'apollon'],
  ['dinamozagreb', 'hajduk'], ['hajduk', 'rijeka'], ['colocolo', 'uchile'], ['uchile', 'ucatolica'], ['barcelonasc', 'emelec'], ['ldu', 'aucas'], ['ldu', 'idv'],
  ['atlnacional', 'dim'], ['millonarios', 'santafe'], ['americacali', 'depcali'], ['forge', 'york'], ['cavalry', 'pacific'], ['sampdoria', 'genoa'], ['palermo', 'catanzaro'],
];
export const isDerby = (a, b) => DERBIES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function addNews(state, type, title, body, extra = {}) {
  if (!state.news) state.news = [];
  state.news.unshift({ id: uid(), type, title, body, year: state.world.year, week: state.world.week, read: false, ...extra });
  if (state.news.length > 90) state.news.length = 90;
}

const cn = (id) => getTeam(id)?.name || id;
const rating = (state, id) => state.world.clubRating[id];

function aiTransfer(state, big = false) {
  const ids = Object.keys(state.world.clubRating);
  const buyer = pick(big ? ids.filter((id) => rating(state, id) >= 80) : ids);
  const sellers = ids.filter((id) => id !== buyer && rating(state, id) < rating(state, buyer) - 1 && rating(state, id) > rating(state, buyer) - 14);
  if (!sellers.length) return;
  const seller = pick(sellers);
  const fee = Math.round((1e5 * Math.exp((rating(state, buyer) - 55) / 5.5) * rand(0.6, 1.4)) / 1e4) * 1e4;
  // usa um jogador real do plantel do vendedor (leva os golos com ele)
  const moved = moveSquadPlayer(state.world, seller, buyer);
  const who = moved ? `${POS_NAME[moved.pos] || 'jogador'} ${moved.name}` : `${pick(POS)} ${fakeName()}`;
  addNews(state, 'transferencia', `${cn(buyer)} contrata ao ${cn(seller)}`,
    `O **${cn(buyer)}** chegou a acordo com o ${cn(seller)} pela transferência do ${who}, por **${money(fee)}**.`);
}

// Chamado depois de cada jornada do jogador. `reach` = reachInfo(state).
export function weeklyNews(state, match, reach) {
  const p = state.player;
  const w = state.world;
  const myClub = p.contract.clubId;

  // Sobre ti
  if (match.rating !== null) {
    if (match.rating >= 8 || match.stats.goals >= 2) {
      addNews(state, 'jogador', `${p.name} brilha frente ao ${cn(match.oppId)}`,
        `Exibição de **nota ${match.rating.toFixed(1)}**${match.stats.goals ? ` com **${match.stats.goals} golo(s)**` : ''}${match.stats.assists ? ` e ${match.stats.assists} assistência(s)` : ''}. Os adeptos do ${cn(myClub)} já cantam o nome do jovem.`);
    } else if (match.rating <= 5) {
      addNews(state, 'jogador', `Noite para esquecer para ${p.name}`,
        `Nota **${match.rating.toFixed(1)}** frente ao ${cn(match.oppId)}. A imprensa questiona a forma do jogador.`);
    }
  }

  // Rumores: clubes acima do teu, dentro do alcance
  if (p.reputation >= 12 && chance(0.12 + p.reputation / 250 + (state.window ? 0.15 : 0))) {
    const cur = rating(state, myClub);
    const pool = Object.keys(w.clubRating).filter((id) => id !== myClub && rating(state, id) > cur && rating(state, id) <= reach.max + 3);
    if (pool.length) {
      const club = pick(pool);
      p.rumors = [...(p.rumors || []).filter((r) => r.clubId !== club), { clubId: club, year: w.year }].slice(-6);
      addNews(state, 'rumor', `${cn(club)} de olho em ${p.name}?`,
        `Segundo a imprensa desportiva, observadores do **${cn(club)}** estiveram na bancada no último jogo. ${state.window ? 'Com o mercado aberto, uma proposta não está fora de questão.' : 'O clube poderá avançar na próxima janela de mercado.'}`);
    }
  }

  // Publicidade de um patrocinador ativo, de vez em quando
  if (p.sponsors.length && chance(0.1)) sponsorAd(state, pick(p.sponsors).brandId);

  // Transferências no mundo
  const n = state.window ? 2 + (chance(0.5) ? 1 : 0) : chance(0.3) ? 1 : 0;
  for (let i = 0; i < n; i++) aiTransfer(state, chance(0.35));

  // Surpresa da jornada
  if (chance(0.55)) {
    let best = null;
    for (const [lid, lg] of Object.entries(w.leagues)) {
      for (const r of lg.results.filter((x) => x.round === match.round)) {
        const dr = rating(state, r.h) - rating(state, r.a);
        const upset = r.gh < r.ga && dr >= 6 ? dr : r.ga < r.gh && -dr >= 4 ? -dr : 0;
        if (upset && (!best || upset > best.upset)) best = { ...r, upset, lid };
      }
    }
    if (best) {
      const winner = best.gh > best.ga ? best.h : best.a;
      const loser = winner === best.h ? best.a : best.h;
      addNews(state, 'resultado', `Surpresa na ${leagueById(best.lid).name}!`,
        `O **${cn(winner)}** venceu o ${cn(loser)} por **${Math.max(best.gh, best.ga)}-${Math.min(best.gh, best.ga)}**, um dos resultados da jornada.`);
    }
  }

  // Líderes a cada 4 jornadas
  if (w.week % 4 === 0 && w.week > 0) {
    const lid = w.clubLeague[myClub];
    const top = standings(w.leagues[lid])[0];
    addNews(state, 'resultado', `${cn(top.id)} lidera a ${leagueById(lid).name}`,
      `Após ${top.p} jornadas, o **${cn(top.id)}** soma **${top.pts} pontos**${top.id === myClub ? ' — e tu fazes parte disto!' : '.'}`);
  }

  // Resultados dos dérbis da jornada: os do teu campeonato sempre; dos outros, só um clássico grande de vez em quando
  const myLid = w.clubLeague[myClub];
  const derbies = [];
  for (const [lid, lg] of Object.entries(w.leagues)) {
    for (const r of lg.results.filter((x) => x.round === match.round && isDerby(x.h, x.a))) derbies.push({ ...r, lid });
  }
  const big = (r) => rating(state, r.h) + rating(state, r.a);
  const mineLg = derbies.filter((r) => r.lid === myLid);
  const others = derbies.filter((r) => r.lid !== myLid && big(r) >= 150).sort((a, b) => big(b) - big(a));
  const shown = [...mineLg.slice(0, 1), ...(others.length && chance(0.2) ? [pick(others.slice(0, 3))] : [])];
  for (const r of shown) {
    const mine = r.h === myClub || r.a === myClub;
    const txt = r.gh === r.ga
      ? `Tudo empatado (**${r.gh}-${r.ga}**) entre o ${cn(r.h)} e o ${cn(r.a)}. Ninguém ficou com a cidade.`
      : `O **${cn(r.gh > r.ga ? r.h : r.a)}** venceu o ${cn(r.gh > r.ga ? r.a : r.h)} por **${Math.max(r.gh, r.ga)}-${Math.min(r.gh, r.ga)}**. Festa de um lado, silêncio do outro.`;
    addNews(state, 'rivalidade', `Dérbi: ${cn(r.h)} ${r.gh}-${r.ga} ${cn(r.a)}`, `${txt}${mine ? ` (${leagueById(r.lid).name}, com ${p.name} em campo.)` : ` (${leagueById(r.lid).name})`}`);
  }

  // Próximo dérbi
  const next = findFixture(w, myClub, w.week);
  if (next && isDerby(next.h, next.a)) {
    addNews(state, 'rivalidade', `Dérbi à vista: ${cn(next.h)} x ${cn(next.a)}`,
      `A cidade não fala de outra coisa. Jogo de **rivalidade máxima** esta semana — uma boa exibição vale reputação a dobrar junto dos adeptos.`);
  } else if (chance(0.25)) {
    for (const lg of Object.values(w.leagues)) {
      const f = (lg.fixtures[w.week] || []).find(([h, a]) => isDerby(h, a));
      if (f) {
        addNews(state, 'rivalidade', `Clássico: ${cn(f[0])} x ${cn(f[1])}`, `Os dois rivais medem forças esta jornada. Ambiente de **alta tensão** esperado.`);
        break;
      }
    }
  }
}

// Anúncios dos patrocinadores (aparecem ao assinar e, de vez em quando, durante o contrato)
const AD_SLOGANS = {
  bebidas: (b, p) => (/água/i.test(b) ? `A melhor água é a **${b}**. Experimenta já!` : `**${b}**: a energia de ${p} em cada lata. Experimenta já!`),
  chuteiras: (b, p) => `${p} só joga com **${b}**. Sente cada toque na bola.`,
  relogios: (b, p) => `**${b}**. O tempo dos campeões — no pulso de ${p}.`,
  automoveis: (b, p) => `${p} já conduz um **${b}**. Marca hoje o teu test drive!`,
  roupa: (b, p) => `Veste-te como ${p}. Nova coleção **${b}** já nas lojas.`,
  tecnologia: (b, p) => `Os golos de ${p}, no ecrã do teu **${b}**. Tecnologia de campeão.`,
  banco: (b, p) => `**${b}**: o banco que acredita no talento. Como ${p}.`,
  comida: (b, p) => `O petisco preferido de ${p} depois do treino? **${b}**. Pede já!`,
  funeraria: (b, p) => `**${b}**: porque um dia todos penduramos as chuteiras. ${p} já tratou do seu plano.`,
  cripto: (b, p) => `${p} confia na **${b}**. Para a lua e mais além! (o valor pode descer... muito)`,
  saude: (b, p) => `Até os pés de ${p} sofrem. **${b}** — chuteiras sem dor.`,
  encontros: (b, p) => `${p} encontrou o amor? Descobre na **${b}**. 💘`,
  seguros: (b, p) => `**${b}**: cobrimos quase tudo. ${p} acha que sim.`,
  beleza: (b, p) => `O segredo do penteado de ${p}? **${b}**. Ninguém nota a diferença!`,
};

export function sponsorAd(state, brandId, isNew = false) {
  const b = BRANDS.find((x) => x.id === brandId);
  if (!b) return;
  const p = state.player;
  const slogan = (AD_SLOGANS[b.cat] || ((bn) => `**${bn}**. Escolha de campeões.`))(b.name, p.name);
  addNews(state, 'anuncio', isNew ? `${b.name} × ${p.name}` : b.name,
    `${slogan}${isNew ? `\n\n${p.name} é o novo rosto da ${b.name}.` : ''}`, { brandId: b.id });
}

// Campeões no fim da época: só as ligas principais e as do país onde jogas (senão as notícias enchem-se de títulos)
export function seasonEndNews(state) {
  const myCountry = leagueById(state.world.clubLeague[state.player.contract.clubId])?.country;
  for (const l of LEAGUES) {
    if (l.tier > 1 && l.country !== myCountry) continue;
    const top = standings(state.world.leagues[l.id])[0];
    if (top) addNews(state, 'resultado', `${cn(top.id)} campeão da ${l.name}`, `O **${cn(top.id)}** conquistou a ${l.name} ${seasonLabel(state.world.year)} com **${top.pts} pontos**.`);
  }
}

export function windowNews(state) {
  for (let i = 0; i < 3; i++) aiTransfer(state, i === 0);
}
