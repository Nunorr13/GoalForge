// Falência, dívida ao banco, tribunal e prisão.
import { itemDef } from './data/shop.js';
import { CLUBS } from './data/leagues.js';
import { inbox } from './inbox.js';
import { addTrait } from './playstyle.js';
import { addNews } from './news.js';
import { money, shuffle, clamp, chance } from './utils.js';

// Perguntas do tribunal: uma resposta convence o juiz (good), a outra não (bad)
export const COURT_QUESTIONS = [
  { q: 'Porque é que deixou de pagar as prestações ao banco?', good: 'Perdi rendimentos com uma fase má, mas já tenho um plano para pagar.', bad: 'Achei que um jogador conhecido não precisava de pagar.' },
  { q: 'Comprou bens de luxo meses antes da falência. Pode explicar?', good: 'Foi um erro de gestão. Já vendi o que pude e procurei ajuda financeira.', bad: 'Um craque tem de andar com estilo, senhor juiz.' },
  { q: 'Tem algum rendimento que possa usar para pagar a dívida?', good: 'O meu salário. Proponho entregar uma parte todas as semanas.', bad: 'Prefiro não responder a isso.' },
  { q: 'Escondeu algum bem do banco?', good: 'Não. Declarei tudo o que tinha.', bad: 'Só uns relógios, mas esses são de família.' },
  { q: 'Porque não contactou o banco antes de falhar os pagamentos?', good: 'Devia ter contactado. Estou disponível para renegociar já hoje.', bad: 'Pensei que se esqueciam.' },
  { q: 'O seu agente sabia da situação?', good: 'Sabia, e está a ajudar-me a reorganizar as finanças.', bad: 'O agente é que tratava de tudo, a culpa é dele.' },
  { q: 'Gastou dinheiro em festas enquanto devia ao banco?', good: 'Cortei todas as despesas desnecessárias desde que percebi o problema.', bad: 'Um homem também tem de viver.' },
  { q: 'Considera-se responsável por esta situação?', good: 'Sim. Assumo a responsabilidade e quero corrigir.', bad: 'Não. A culpa é do clube, que paga pouco.' },
  { q: 'Como pretende evitar que isto se repita?', good: 'Vou ter um gestor financeiro e um orçamento fixo.', bad: 'Vou esperar por um contrato maior.' },
  { q: 'Tem testemunhas que abonem a seu favor?', good: 'O meu treinador e o capitão podem confirmar o meu compromisso.', bad: 'Não preciso. Toda a gente sabe quem eu sou.' },
  { q: 'Recebeu propostas de dinheiro fácil ultimamente?', good: 'Recebi e recusei. Prefiro pagar com trabalho honesto.', bad: 'Isso não é da conta do tribunal.' },
  { q: 'Porque é que alugou bens que não podia pagar?', good: 'Subestimei os custos. Já devolvi tudo o que pude.', bad: 'Pareciam baratos à semana.' },
  { q: 'Aceitaria um plano de pagamento mais longo?', good: 'Sim, aceito qualquer plano razoável.', bad: 'Só se a dívida for perdoada.' },
  { q: 'A sua família depende de si financeiramente?', good: 'Depende, e é por eles que vou cumprir o plano até ao fim.', bad: 'Não. O dinheiro é só para mim.' },
  { q: 'Já tinha tido problemas financeiros antes?', good: 'Não, foi a primeira vez, e aprendi a lição.', bad: 'Algumas vezes, mas resolveu-se sempre sozinho.' },
  { q: 'Investiu em criptomoedas ou negócios de risco?', good: 'Fiz um investimento errado, mas já saí e assumo a perda.', bad: 'Sim, e vou investir mais para recuperar tudo.' },
  { q: 'O que diria ao banco, se estivesse aqui presente?', good: 'Peço desculpa e garanto que vou pagar cada cêntimo.', bad: 'Que vão cobrar a outro.' },
  { q: 'Porque é que o tribunal deve acreditar em si?', good: 'Porque já comecei a pagar e trago provas disso.', bad: 'Porque sou bom jogador.' },
  { q: 'Estaria disposto a fazer trabalho comunitário?', good: 'Com todo o gosto, por exemplo nas escolas de futebol.', bad: 'Isso é para quem não tem mais nada para fazer.' },
  { q: 'Tem consciência das consequências se for condenado?', good: 'Tenho, e é por isso que levo este processo muito a sério.', bad: 'Não acredito que me prendam.' },
  { q: 'O seu clube sabe deste processo?', good: 'Sabe. Fui transparente com a direção.', bad: 'Não, e espero que nunca saiba.' },
];
export const COURT_SIZE = 4;
export const COURT_TO_WIN = 3;

// ---------- Falência ----------

// Se o saldo cair muito abaixo de zero, o banco apreende os bens e transforma o resto em dívida
export function checkBankruptcy(state) {
  const p = state.player;
  if (p.debt || p.prison || !p.contract) return;
  const limit = Math.max(5000, p.contract.wage * 3);
  if (p.money >= -limit) return;
  let recovered = 0;
  const taken = [];
  for (const x of p.items) {
    const d = itemDef(x.itemId);
    if (!d) continue;
    if (x.mode === 'compra') recovered += Math.round((x.paid || d.price) * 0.5);
    taken.push(d.name);
  }
  p.items = [];
  p.money += recovered;
  const takenTxt = taken.length ? `Foram apreendidos: **${taken.join(', ')}** (valor recuperado: ${money(recovered)}).` : 'Não tinhas bens para apreender.';
  if (p.money >= 0) {
    inbox(state, '🏦 O banco apreendeu os teus bens', `O teu saldo estava muito negativo. ${takenTxt} A conta ficou regularizada.`, 'info', null, 'Banco Central de Crédito');
    return;
  }
  const amount = Math.round(-p.money);
  p.money = 0;
  // quanto maior a dívida, mais tempo para pagar
  const weeks = clamp(Math.round(8 + Math.sqrt(amount) / 6), 8, 104);
  p.debt = { total: amount, left: amount, weeks, weekly: Math.ceil(amount / weeks), missed: 0 };
  inbox(state, '🏦 Falência: o banco executou a dívida',
    `O teu saldo chegou a um valor insustentável. ${takenTxt}\n\nFica uma dívida de **${money(amount)}**, a pagar em **${weeks} semanas** (prestação de **${money(p.debt.weekly)}/semana**, descontada automaticamente). Se falhares **3 prestações**, o caso segue para tribunal.`,
    'info', null, 'Banco Central de Crédito');
  addNews(state, 'jogador', `${p.name} declarado falido`, `O banco apreendeu os bens do jogador, que fica com uma dívida de **${money(amount)}**.`);
}

// Prestação semanal da dívida
export function debtWeekly(state) {
  const p = state.player;
  const d = p.debt;
  if (!d || p.prison) return;
  if (state.inbox.some((m) => m.kind === 'court' && !m.resolved)) return;
  if (p.money >= d.weekly) {
    const pay = Math.min(d.weekly, d.left);
    p.money -= pay;
    d.left -= pay;
    if (d.left <= 0) {
      p.debt = null;
      inbox(state, '✅ Dívida paga', 'Pagaste a última prestação. Estás livre de dívidas com o banco.', 'info', null, 'Banco Central de Crédito');
    }
    return;
  }
  d.missed++;
  if (d.missed >= 3) {
    const qs = shuffle(COURT_QUESTIONS.map((_, i) => i)).slice(0, COURT_SIZE);
    inbox(state, '⚖️ Citação para tribunal',
      `Falhaste **${d.missed} prestações** da dívida (faltam **${money(d.left)}**). O banco levou-te a tribunal: vais ter de responder a ${COURT_SIZE} perguntas do juiz. Se te justificares bem, és ilibado. Caso contrário, podes ser condenado a prisão.`,
      'court', { qs, flips: qs.map(() => chance(0.5)), i: 0, score: 0 }, 'Tribunal Judicial');
  } else {
    inbox(state, `⚠️ Prestação em falta (${d.missed}/3)`,
      `Não tinhas **${money(d.weekly)}** para pagar a prestação desta semana. Ao fim de 3 prestações em falta, o banco avança para tribunal.`,
      'info', null, 'Banco Central de Crédito');
  }
}

// ---------- Tribunal ----------

export function courtQuestion(msg) {
  const d = msg.data;
  const q = COURT_QUESTIONS[d.qs[d.i]];
  const opts = [{ id: 'good', label: q.good }, { id: 'bad', label: q.bad }];
  return { n: d.i + 1, total: d.qs.length, q: q.q, options: d.flips[d.i] ? opts.reverse() : opts };
}

// Regista a resposta; quando acaba, decide a sentença. Devolve { done, verdict, text }
export function answerCourt(state, msg, optId) {
  const d = msg.data;
  if (optId === 'good') d.score++;
  d.i++;
  if (d.i < d.qs.length) return { done: false };
  msg.resolved = true;
  const p = state.player;
  const debt = p.debt;
  if (d.score >= COURT_TO_WIN) {
    // ilibado: a dívida é renegociada (30% perdoado, mais prazo)
    debt.left = Math.round(debt.left * 0.7);
    debt.weeks = clamp(Math.round(8 + Math.sqrt(debt.left) / 6) + 12, 8, 116);
    debt.weekly = Math.ceil(debt.left / debt.weeks);
    debt.missed = 0;
    msg.answer = `Ilibado (${d.score}/${d.qs.length} respostas convincentes). A dívida foi renegociada.`;
    const text = `O juiz considerou a tua defesa convincente (${d.score}/${d.qs.length}). Estás ilibado: 30% da dívida foi perdoada e tens um novo plano de **${money(debt.weekly)}/semana**.`;
    inbox(state, '⚖️ Sentença: ilibado', text, 'info', null, 'Tribunal Judicial');
    return { done: true, verdict: 'ilibado', text };
  }
  // condenado: prisão conforme o valor em dívida e despedimento
  const weeks = clamp(Math.round(2 + debt.left / 15000), 2, 30);
  const club = p.contract.clubId;
  p.prison = { weeks, total: weeks, clubId: club };
  addTrait(p, 'prison');
  p.blacklist = [...new Set([...(p.blacklist || []), club])];
  p.contract.endYear = state.world.year - 1; // contrato rescindido
  p.reputation = clamp(p.reputation - 15, 0, 100);
  p.fans = clamp(p.fans - 20, 0, 100);
  p.sponsors = [];
  p.debt = null; // a pena substitui a dívida
  state.offers = [];
  state.window = null;
  state.phase = 'prison';
  msg.answer = `Condenado (${d.score}/${d.qs.length}). ${weeks} semanas de prisão.`;
  const text = `O juiz não ficou convencido (${d.score}/${d.qs.length}). Foste condenado a **${weeks} semanas de prisão**. O **${CLUBS[club].name}** rescindiu o teu contrato e não quer voltar a ser associado a ti.`;
  inbox(state, '⚖️ Sentença: condenado', text, 'info', null, 'Tribunal Judicial');
  addNews(state, 'jogador', `${p.name} condenado a ${weeks} semanas de prisão`, `O jogador foi condenado por dívidas ao banco e despedido pelo **${CLUBS[club].name}**.`);
  return { done: true, verdict: 'condenado', text };
}
