// Entrevistas antes e depois dos jogos. Acontecem de 5 em 5 a 10 em 10 jogos (mais cedo em jogos grandes
// e para o capitão). Cada resposta tem efeitos: reputação, adeptos, treinador e confiança para o próximo jogo.
import { getTeam } from './data/nations.js';
import { isDerby } from './news.js';
import { fixturesForWeek, compInfo } from './comps.js';
import { findFixture } from './season.js';
import { clamp, chance, pick, randInt } from './utils.js';
import { addTrait } from './playstyle.js';
import { mediaFor, mediaById, reporterName } from './data/media.js';
import { randomAvatar } from './avatar.js';
import { leagueById } from './data/leagues.js';

const cn = (id) => getTeam(id)?.name || id;

// Importância de um jogo (1 = jornada normal)
export function gameImportance(fx) {
  if (!fx) return 1;
  if (fx.national) return 1.6;
  let imp = 1;
  const kind = compInfo(fx.compId || fx.leagueId)?.kind;
  if (kind === 'euro') imp = 1.6;
  if (fx.knockout) imp = Math.max(imp, 1.8);
  if (/Final/.test(fx.roundName || '') && !/Meias|Quartos|Oitavos/.test(fx.roundName)) imp = 4;
  else if (/Meias/.test(fx.roundName || '')) imp = Math.max(imp, 2.5);
  if (isDerby(fx.h, fx.a)) imp = Math.max(imp, 2.5);
  return imp;
}

// Próximo jogo importante do clube nesta semana (já depois de avançar a semana)
function nextBigGame(state) {
  const w = state.world;
  const club = state.player.contract.clubId;
  const games = [];
  const lf = findFixture(w, club, w.week);
  if (lf) games.push({ h: lf.h, a: lf.a, compId: lf.leagueId, roundName: `Jornada ${w.week + 1}` });
  for (const comp of Object.values(w.comps || {})) {
    if (comp.national || comp.done) continue;
    for (const f of fixturesForWeek(comp, w.week)) if (f.h === club || f.a === club) games.push(f);
  }
  let best = null;
  for (const g of games) {
    const imp = gameImportance(g);
    if (!best || imp > best.imp) best = { ...g, imp, opp: g.h === club ? g.a : g.h };
  }
  return best;
}

// fx: rep, fans, coach (relação), boost (overall no próximo jogo), energy
const POST = {
  win: {
    q: (c) => `Vitória frente ao ${c.opp}${c.derby ? ' no dérbi' : ''}. O que fez a diferença hoje?`,
    options: [
      { id: 'equipa', label: 'O grupo. Ninguém ganha sozinho.', fx: { coach: 3, fans: 2 }, txt: 'O balneário gostou de ouvir isso.' },
      { id: 'eu', label: 'Fiz o que tinha a fazer. E quero mais.', fx: { rep: 1.5, coach: -1 }, txt: 'A frase fez manchetes. Reputação a subir.' },
      { id: 'adeptos', label: 'Esta vitória é dos adeptos!', fx: { fans: 5 }, txt: 'A bancada adorou. Os adeptos estão contigo.' },
    ],
  },
  derbyWin: {
    q: (c) => `Ganharam o dérbi ao ${c.opp}! Alguma mensagem para os rivais?`,
    options: [
      { id: 'respeito', label: 'Respeito total. Hoje fomos melhores.', fx: { coach: 3, rep: 0.8 }, txt: 'Classe. Até os rivais elogiaram.' },
      { id: 'provocar', label: 'A cidade tem dono — e não são eles!', fx: { fans: 8, rep: 1.5, coach: -4 }, txt: 'Os adeptos estão ao rubro. O treinador pediu mais calma.' },
      { id: 'proximo', label: 'Já estou a pensar no próximo jogo.', fx: { coach: 4, boost: 1 }, txt: 'Foco total. Entras no próximo jogo com confiança.' },
    ],
  },
  draw: {
    q: (c) => `Empate com o ${c.opp}. Sabe a pouco?`,
    options: [
      { id: 'positivo', label: 'Um ponto é um ponto. Seguimos.', fx: { coach: 2 }, txt: 'Resposta sensata.' },
      { id: 'exigente', label: 'Sabe a muito pouco. Temos de ser mais ambiciosos.', fx: { fans: 3, rep: 0.6, boost: 0.8 }, txt: 'Os adeptos gostaram da ambição.' },
      { id: 'arbitro', label: 'Falem com o árbitro...', fx: { fans: 2, rep: 0.4, coach: -2, money: -0.5 }, txt: 'Levaste uma multa da federação pelas declarações.' },
    ],
  },
  loss: {
    q: (c) => `Derrota com o ${c.opp}. O que falhou?`,
    options: [
      { id: 'assumir', label: 'Assumo a minha parte. Temos de fazer melhor.', fx: { coach: 4, fans: 2 }, txt: 'Postura de líder. O treinador e os adeptos respeitam isso.' },
      { id: 'volta', label: 'Vamos dar a volta já no próximo jogo.', fx: { fans: 2, boost: 1.2 }, txt: 'Promessa feita. Vais entrar no próximo jogo com sangue na guelra.' },
      { id: 'colegas', label: 'Alguns colegas não estiveram ao nível.', fx: { coach: -8, fans: -4, rep: 0.5 }, txt: 'O balneário não gostou nada. Relação com o treinador a cair.' },
    ],
  },
  star: {
    q: () => 'Fala-se de ti nos grandes clubes e na seleção. Como lidas com isso?',
    options: [
      { id: 'focado', label: 'Estou focado no meu clube.', fx: { fans: 4, coach: 2 }, txt: 'Os adeptos adoraram a resposta.' },
      { id: 'sonho', label: 'Quem é que não sonha mais alto?', fx: { rep: 2, fans: -3 }, txt: 'Os clubes grandes ouviram. Os teus adeptos ficaram desconfiados.' },
      { id: 'nada', label: 'Sem comentários.', fx: {}, txt: 'Nada a declarar.' },
    ],
  },
  bad: {
    q: () => 'Hoje não correu bem. Estás a sentir a pressão?',
    options: [
      { id: 'trabalho', label: 'Pressão é bom. Vou trabalhar ainda mais.', fx: { coach: 3, boost: 0.6 }, txt: 'O treinador gostou da atitude.' },
      { id: 'criticos', label: 'Os críticos não me conhecem.', fx: { rep: 0.4, fans: -2 }, txt: 'A resposta dividiu opiniões.' },
      { id: 'pausa', label: 'Preciso de descansar a cabeça.', fx: { energy: 10, coach: -1 }, txt: 'Uns dias mais tranquilos fizeram-te bem.' },
    ],
  },
};

const PRE = {
  derby: {
    q: (c) => `Dérbi com o ${c.opp} esta semana. Que mensagem deixas aos rivais?`,
    options: [
      { id: 'respeito', label: 'Respeito, mas vamos lá para ganhar.', fx: { coach: 2, boost: 0.6 }, txt: 'Declarações equilibradas.' },
      { id: 'provocar', label: 'Vamos passar por cima deles.', fx: { rep: 1.5, fans: 5, boost: 'risk' }, txt: 'Os adeptos vibram... agora tens de cumprir.' },
      { id: 'campo', label: 'Falo dentro de campo.', fx: { boost: 1 }, txt: 'Concentração máxima para o dérbi.' },
    ],
  },
  final: {
    q: (c) => `${c.round} com o ${c.opp}${c.comp ? ` (${c.comp})` : ''}. Sentes o peso do jogo?`,
    options: [
      { id: 'nasci', label: 'Nasci para estes jogos.', fx: { rep: 1, boost: 'risk' }, txt: 'Confiança no máximo. Ou sai muito bem, ou pesa.' },
      { id: 'calma', label: 'É um jogo como os outros. Calma.', fx: { coach: 3, boost: 0.8 }, txt: 'Serenidade. O treinador gostou.' },
      { id: 'promessa', label: 'Prometo o troféu aos adeptos!', fx: { fans: 6, boost: 0.5 }, txt: 'Os adeptos acreditam em ti.' },
    ],
  },
  europe: {
    q: (c) => `Noite europeia com o ${c.opp}. O que esperas?`,
    options: [
      { id: 'montra', label: 'É a montra ideal para mostrar o que valho.', fx: { rep: 1.2, boost: 'risk' }, txt: 'Toda a Europa vai estar a ver.' },
      { id: 'grupo', label: 'Um jogo de cada vez, em equipa.', fx: { coach: 3, boost: 0.6 }, txt: 'Resposta de equipa.' },
      { id: 'adeptos', label: 'Quero ver o estádio cheio!', fx: { fans: 4 }, txt: 'Os adeptos responderam à chamada.' },
    ],
  },
  normal: {
    q: (c) => `Próximo adversário: ${c.opp}. Como te estás a preparar?`,
    options: [
      { id: 'treino', label: 'A treinar forte, como sempre.', fx: { coach: 2, boost: 0.5 }, txt: 'O treinador gostou.' },
      { id: 'golo', label: 'Prometo um golo.', fx: { fans: 4, rep: 0.6, boost: 'risk' }, txt: 'Promessa feita aos adeptos.' },
      { id: 'humilde', label: 'O adversário merece todo o respeito.', fx: { coach: 1, fans: 1 }, txt: 'Discurso cauteloso.' },
    ],
  },
};

function makeMsg(state, kind, ctx, pool, title) {
  const cap = state.player.captain ? ' Como capitão, as tuas palavras pesam mais.' : '';
  // quem faz a pergunta: um repórter de uma TV, rádio ou jornal do país onde jogas
  const country = leagueById(state.world.clubLeague[state.player.contract.clubId])?.country;
  const media = mediaFor(country);
  const reporter = { name: reporterName(), avatar: randomAvatar() };
  return {
    title,
    body: `${pool.q(ctx)}${cap}`,
    from: `${reporter.name} · ${mediaById(media.id).name}`,
    data: { ev: 'interview', kind, ctx, media: media.id, reporter, options: pool.options.map(({ id, label }) => ({ id, label })), fx: Object.fromEntries(pool.options.map((o) => [o.id, { ...o.fx, txt: o.txt }])) },
  };
}

// Chamado depois de cada jogo do utilizador: desconta ao contador consoante a importância
export function countInterviewGame(state, match) {
  const p = state.player;
  if (state.interviewIn == null) state.interviewIn = randInt(5, 10);
  const imp = gameImportance(match.fx) * (p.captain ? 1.5 : 1);
  state.interviewIn -= imp;
  // guarda o contexto do último jogo para a entrevista pós-jogo
  const us = match.score.us, them = match.score.them;
  state.lastInterviewCtx = {
    opp: cn(match.fx.opp || match.oppId), derby: isDerby(match.fx.h, match.fx.a) && !match.national,
    result: us > them ? 'win' : us < them ? 'loss' : 'draw', rating: match.rating, goals: match.stats.goals, imp,
  };
  // consome a confiança da entrevista anterior
  if (p.boost) p.boost = null;
}

// No fim da semana (depois de avançar): decide se há entrevista e de que tipo
export function maybeInterview(state) {
  const p = state.player;
  if (state.interviewIn == null) state.interviewIn = randInt(5, 10);
  const big = nextBigGame(state);
  const bigSoon = big && big.imp >= 2.5 && state.interviewIn <= 4;
  if (state.interviewIn > 0 && !bigSoon) return null;
  state.interviewIn = randInt(5, 10);
  const last = state.lastInterviewCtx;
  let msg;
  if (big && (big.imp >= 1.6 || !last || last.rating == null || chance(0.4))) {
    const ctx = { opp: cn(big.opp), round: /Final/.test(big.roundName || '') && !/Meias|Quartos|Oitavos/.test(big.roundName) ? 'Final' : big.roundName || 'Jogo decisivo', comp: compInfo(big.compId)?.name };
    const kind = isDerby(big.h, big.a) ? 'derby' : big.imp >= 2.5 ? 'final' : compInfo(big.compId)?.kind === 'euro' ? 'europe' : 'normal';
    msg = makeMsg(state, kind, ctx, PRE[kind], '🎙️ Antevisão: conferência de imprensa');
  } else if (last && last.rating != null) {
    let kind = last.result;
    if (last.derby && last.result === 'win') kind = 'derbyWin';
    else if (last.rating >= 8 && chance(0.5)) kind = 'star';
    else if (last.rating <= 5.5) kind = 'bad';
    msg = makeMsg(state, kind, last, POST[kind], '🎙️ Flash interview');
  } else return null;
  return msg;
}

// Aplica a resposta escolhida
export function resolveInterview(state, msg, optId) {
  const p = state.player;
  const fx = msg.data.fx?.[optId] || {};
  addTrait(p, 'interviews');
  if (['colegas', 'provocar', 'arbitro'].includes(optId)) addTrait(p, 'clashes');
  const r = (k, v) => { if (v) p[k] = clamp(p[k] + v * (p.captain && k === 'reputation' ? 1.2 : 1), 0, 100); };
  r('reputation', fx.rep);
  r('fans', fx.fans);
  r('coachRelation', fx.coach);
  if (fx.energy) p.energy = clamp(p.energy + fx.energy, 0, 100);
  if (fx.money) p.money -= Math.round(Math.max(500, p.contract.wage * -fx.money) / 100) * 100;
  let extra = '';
  if (fx.boost) {
    // 'risk': confiança alta que pode correr mal (mais provável correr bem com boa forma e muita reputação)
    const v = fx.boost === 'risk' ? (chance(0.55 + p.reputation / 400) ? 2 : -1.5) : fx.boost;
    p.boost = { v };
    extra = v > 0 ? ` (+${v} de confiança no próximo jogo)` : ' (a pressão pode pesar no próximo jogo)';
  }
  return `${fx.txt || 'Entrevista concluída.'}${extra}`;
}
