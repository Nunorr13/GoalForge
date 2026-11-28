// Notícias: transferências do mundo, rumores sobre ti, dérbis, resultados, promoções da loja.
import { CLUBS, LEAGUES, leagueById } from './data/leagues.js';
import { TEAMMATE_NAMES } from './data/content.js';
import { standings, findFixture, seasonLabel } from './season.js';
import { uid, pick, chance, rand, money } from './utils.js';

export const NEWS_TYPES = {
  jogador: { icon: '⭐', label: 'Sobre ti' },
  rumor: { icon: '🗣️', label: 'Rumores' },
  transferencia: { icon: '🔁', label: 'Transferências' },
  rivalidade: { icon: '🔥', label: 'Rivalidades' },
  resultado: { icon: '📊', label: 'Resultados' },
  promocao: { icon: '🏷️', label: 'Promoções' },
};

const FIRST = ['João', 'Tiago', 'Diogo', 'André', 'Bruno', 'Rafael', 'Lucas', 'Gonçalo', 'Pedro', 'Martim', 'Mateus', 'Rodrigo',
  'Leo', 'Marco', 'Kevin', 'Luca', 'Jonas', 'Erik', 'Hugo', 'Iván', 'Pablo', 'Samuel', 'Noah', 'Victor', 'Yuri', 'Adama', 'Kofi', 'Mehdi'];
const POS = ['avançado', 'extremo', 'médio', 'médio defensivo', 'defesa central', 'lateral', 'guarda-redes'];
const fakeName = () => `${pick(FIRST)} ${pick(TEAMMATE_NAMES)}`;

// Pares de rivais (ids internos)
export const DERBIES = [
  ['benfica', 'sporting'], ['benfica', 'porto'], ['porto', 'sporting'], ['braga', 'vitoria'], ['benficab', 'sportingb'],
  ['mancity', 'manutd'], ['liverpool', 'everton'], ['arsenal', 'tottenham'], ['liverpool', 'manutd'], ['chelsea', 'arsenal'],
  ['realmadrid', 'atletico'], ['realmadrid', 'barcelona'], ['barcelona', 'espanyol'], ['betis', 'sevilla'], ['athletic', 'realsociedad'],
  ['inter', 'milan'], ['roma', 'lazio'], ['juventus', 'torino'], ['juventus', 'inter'], ['genoa', 'pisa'],
  ['dortmund', 'bayern'], ['hamburg', 'stpauli'], ['dortmund', 'gladbach'], ['psg', 'marseille'], ['lyon', 'marseille'], ['nice', 'monaco'],
];
export const isDerby = (a, b) => DERBIES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export function addNews(state, type, title, body) {
  if (!state.news) state.news = [];
  state.news.unshift({ id: uid(), type, title, body, year: state.world.year, week: state.world.week, read: false });
  if (state.news.length > 90) state.news.length = 90;
}

const cn = (id) => CLUBS[id].name;
const rating = (state, id) => state.world.clubRating[id];

function aiTransfer(state, big = false) {
  const ids = Object.keys(state.world.clubRating);
  const buyer = pick(big ? ids.filter((id) => rating(state, id) >= 80) : ids);
  const sellers = ids.filter((id) => id !== buyer && rating(state, id) < rating(state, buyer) - 1 && rating(state, id) > rating(state, buyer) - 14);
  if (!sellers.length) return;
  const seller = pick(sellers);
  const fee = Math.round((1e5 * Math.exp((rating(state, buyer) - 55) / 5.5) * rand(0.6, 1.4)) / 1e4) * 1e4;
  const who = `${pick(POS)} ${fakeName()}`;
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

export function seasonEndNews(state) {
  for (const l of LEAGUES) {
    const top = standings(state.world.leagues[l.id])[0];
    if (top) addNews(state, 'resultado', `${cn(top.id)} campeão da ${l.name}`, `O **${cn(top.id)}** conquistou a ${l.name} ${seasonLabel(state.world.year)} com **${top.pts} pontos**.`);
  }
}

export function windowNews(state) {
  for (let i = 0; i < 3; i++) aiTransfer(state, i === 0);
}
