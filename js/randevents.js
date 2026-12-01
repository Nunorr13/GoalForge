// Eventos aleatórios em pop-up: escolhas com consequências (boas ou más, algumas dependem da sorte e da relação
// com o treinador/adeptos). fx: rep, fans, coach, energy, money (€), wageMoney (× salário semanal), boost (próximo jogo),
// xp ({ atributo: quantidade }), injury (semanas), trait.
import { clamp, chance, pick } from './utils.js';
import { addXp } from './player.js';
import { addTrait } from './playstyle.js';
import { addNews } from './news.js';

const TEAMMATES = ['o Rui', 'o Diego', 'o Marco', 'o Tiago', 'o Kevin', 'o André', 'o Luca', 'o Samuel', 'o Bruno', 'o Mateus'];

export const RAND_EVENTS = [
  {
    id: 'briga', title: '🥊 Confusão no balneário',
    body: (m) => `${m.a} e ${m.b} envolveram-se numa discussão feia depois do treino. O ambiente está tenso.`,
    options: [
      { id: 'acalmar', label: 'Meter-me no meio e tentar acalmar', outcomes: [
        { p: 0.6, fx: { coach: 4, rep: 0.5, boost: 0.5 }, txt: 'Conseguiste acalmar os dois. O balneário respeita-te.' },
        { p: 0.4, fx: { coach: -2, fans: -1, boost: -0.8 }, txt: 'Viraram-se os dois contra ti. Agora o problema também é teu.' }] },
      { id: 'ignorar', label: 'Não me meter', outcomes: [
        { p: 0.5, fx: {}, txt: 'A coisa acalmou sozinha. Nada mudou.' },
        { p: 0.5, fx: { boost: -1, coach: -2 }, txt: 'O mau ambiente arrastou-se e a equipa sentiu-o no jogo.' }] },
    ],
  },
  {
    id: 'emprestimo', title: '💸 Um colega pede-te dinheiro',
    body: (m) => `${m.a} está com problemas e pede-te um empréstimo de ${m.money}.`,
    options: [
      { id: 'emprestar', label: 'Emprestar', outcomes: [
        { p: 0.6, fx: { coach: 2, boost: 0.4 }, txt: 'Ele pagou tudo passado um mês. Ganhaste um amigo para a vida.' },
        { p: 0.4, fx: { money: -1 }, txt: 'Nunca mais viste o dinheiro... nem o colega, que entretanto mudou de clube.' }] },
      { id: 'recusar', label: 'Recusar educadamente', outcomes: [
        { p: 0.7, fx: {}, txt: 'Ele compreendeu.' },
        { p: 0.3, fx: { boost: -0.3 }, txt: 'Ficou chateado e o ambiente entre vocês arrefeceu.' }] },
    ],
  },
  {
    id: 'hospital', title: '🏥 Visita a um hospital pediátrico',
    body: () => 'Uma criança doente é tua fã e pediu para te conhecer. O hospital pergunta se podes passar lá esta semana.',
    options: [
      { id: 'visitar', label: 'Ir visitá-la (perdes um treino)', outcomes: [{ p: 1, fx: { energy: -8, fans: 7, rep: 1.2 }, txt: 'Um momento inesquecível. As imagens correram o país.' }] },
      { id: 'recusar', label: 'Não tenho tempo', outcomes: [
        { p: 0.7, fx: {}, txt: 'Ninguém soube de nada.' },
        { p: 0.3, fx: { fans: -5 }, txt: 'A família contou aos jornais e os adeptos não gostaram.' }] },
    ],
  },
  {
    id: 'reality', title: '📺 Convite para um reality show',
    body: () => 'Uma televisão quer-te como convidado num reality show de famosos. Pagam bem, mas grava-se durante a época.',
    options: [
      { id: 'aceitar', label: 'Aceitar', outcomes: [
        { p: 0.65, fx: { wageMoney: 4, rep: 1, energy: -15, coach: -4 }, txt: 'Ficaste mais famoso (e mais rico), mas o treinador não achou graça.' },
        { p: 0.35, fx: { wageMoney: 4, rep: -1, fans: -4, coach: -6 }, txt: 'Fizeste figuras tristes em direto. Os memes não param.' }] },
      { id: 'recusar', label: 'Recusar: o foco é o futebol', outcomes: [{ p: 1, fx: { coach: 3 }, txt: 'O treinador gostou da tua seriedade.' }] },
    ],
  },
  {
    id: 'posicao', title: '🔄 Jogar fora da posição',
    body: () => 'Com lesões no plantel, o treinador pergunta se aceitas jogar fora da tua posição nas próximas semanas.',
    options: [
      { id: 'aceitar', label: 'Aceitar, pela equipa', outcomes: [{ p: 1, fx: { coach: 7, boost: -0.6 }, txt: 'O treinador agradece. Vais sentir algumas dificuldades no próximo jogo.' }] },
      { id: 'recusar', label: 'Prefiro jogar na minha posição', outcomes: [
        { p: 0.5, fx: { coach: -3 }, txt: 'O treinador aceitou, mas ficou a pensar.' },
        { p: 0.5, fx: { coach: -7 }, txt: 'O treinador não gostou nada. "Aqui quem decide sou eu."' }] },
    ],
  },
  {
    id: 'viral', title: '📱 Um vídeo teu tornou-se viral',
    body: () => 'Um vídeo teu a fazer truques com a bola no treino tem milhões de visualizações.',
    options: [
      { id: 'partilhar', label: 'Partilhar e brincar com a situação', outcomes: [
        { p: 0.8, fx: { rep: 1.5, fans: 4 }, txt: 'As redes adoraram. Ganhaste milhares de seguidores.' },
        { p: 0.2, fx: { rep: 0.5, coach: -3 }, txt: 'O treinador acha que te preocupas mais com as redes do que com o jogo.' }] },
      { id: 'ignorar', label: 'Ignorar', outcomes: [{ p: 1, fx: { rep: 0.4 }, txt: 'O vídeo fez o seu caminho sem ti.' }] },
    ],
  },
  {
    id: 'post', title: '😬 Publicação antiga descoberta',
    body: () => 'Alguém desenterrou uma publicação tua de há anos, de mau gosto. As redes sociais estão a ferver.',
    options: [
      { id: 'desculpa', label: 'Pedir desculpa publicamente', outcomes: [{ p: 1, fx: { fans: 2, rep: -0.5 }, txt: 'O pedido de desculpas foi bem aceite.' }] },
      { id: 'ignorar', label: 'Ignorar e esperar que passe', outcomes: [
        { p: 0.5, fx: {}, txt: 'Dois dias depois ninguém se lembrava.' },
        { p: 0.5, fx: { fans: -7, rep: -1.5, trait: 'clashes' }, txt: 'A polémica cresceu e chegou às televisões.' }] },
    ],
  },
  {
    id: 'lesaocolega', title: '🚑 Um colega lesionou-se com gravidade',
    body: (m) => `${m.a} rompeu o ligamento do joelho e vai estar meses parado.`,
    options: [
      { id: 'visitar', label: 'Visitá-lo e apoiá-lo', outcomes: [{ p: 1, fx: { coach: 3, energy: -4, boost: 0.3 }, txt: 'Ele ficou muito grato. O grupo está mais unido.' }] },
      { id: 'mensagem', label: 'Mandar só uma mensagem', outcomes: [
        { p: 0.7, fx: {}, txt: 'Ele agradeceu a mensagem.' },
        { p: 0.3, fx: { coach: -2 }, txt: 'Alguns colegas acharam pouco.' }] },
    ],
  },
  {
    id: 'solidario', title: '🤝 Jogo solidário',
    body: () => 'Convidam-te para um jogo solidário a favor de uma causa social, no dia de folga.',
    options: [
      { id: 'jogar', label: 'Jogar', outcomes: [
        { p: 0.88, fx: { energy: -18, fans: 5, rep: 1 }, txt: 'Grande festa e muito dinheiro angariado.' },
        { p: 0.12, fx: { energy: -18, fans: 5, rep: 1, injury: 2 }, txt: 'Grande festa... mas sofreste uma pequena lesão.' }] },
      { id: 'recusar', label: 'Descansar', outcomes: [{ p: 1, fx: { energy: 5 }, txt: 'Descansaste. Fica para a próxima.' }] },
    ],
  },
  {
    id: 'investimento', title: '📈 Um "investimento imperdível"',
    body: (m) => `Um amigo de infância garante que, se investires ${m.money} no negócio dele, duplicas o dinheiro num ano.`,
    options: [
      { id: 'investir', label: 'Investir', outcomes: [
        { p: 0.4, fx: { money: 1.6 }, txt: 'Correu bem! Recebeste o dinheiro de volta com um belo lucro.' },
        { p: 0.6, fx: { money: -1 }, txt: 'O negócio faliu. Adeus dinheiro.' }] },
      { id: 'recusar', label: 'Não, obrigado', outcomes: [{ p: 1, fx: {}, txt: 'Melhor prevenir do que remediar.' }] },
    ],
  },
  {
    id: 'veterano', title: '🧓 Conselhos de um veterano',
    body: () => 'O jogador mais velho do plantel oferece-se para ficar contigo depois dos treinos a ensinar-te truques.',
    options: [
      { id: 'aceitar', label: 'Aceitar e ficar mais tempo a treinar', outcomes: [{ p: 1, fx: { energy: -10, xp: 'key', coach: 2 }, txt: 'Aprendeste imenso. Os teus atributos-chave melhoraram.' }] },
      { id: 'recusar', label: 'Agradecer, mas preciso de descansar', outcomes: [{ p: 1, fx: { energy: 4 }, txt: 'Descansaste mais esta semana.' }] },
    ],
  },
  {
    id: 'arbitro', title: '🟨 Polémica com o árbitro',
    body: () => 'No último jogo houve um penálti mal assinalado contra vocês. Os jornalistas querem saber o que pensas.',
    options: [
      { id: 'criticar', label: 'Criticar a arbitragem', outcomes: [
        { p: 0.5, fx: { fans: 4 }, txt: 'Os adeptos aplaudiram.' },
        { p: 0.5, fx: { fans: 3, wageMoney: -1, trait: 'clashes' }, txt: 'A federação multou-te pelas declarações.' }] },
      { id: 'calma', label: '"Os árbitros também erram"', outcomes: [{ p: 1, fx: { coach: 2, rep: 0.3 }, txt: 'Postura elegante. Ganhaste pontos com a imprensa.' }] },
    ],
  },
  {
    id: 'aniversario', title: '🎂 Festa de aniversário do capitão',
    body: () => 'O capitão faz anos e convida o plantel para jantar fora na véspera de um jogo.',
    options: [
      { id: 'ir', label: 'Ir, mas sair cedo', outcomes: [
        { p: 0.7, fx: { boost: 0.4, coach: 1 }, txt: 'Bom ambiente, e voltaste cedo para casa.' },
        { p: 0.3, fx: { energy: -12, boost: -0.4, trait: 'parties' }, txt: 'O "sair cedo" transformou-se em 3 da manhã...' }] },
      { id: 'faltar', label: 'Ficar em casa', outcomes: [
        { p: 0.6, fx: { energy: 5 }, txt: 'Chegaste fresco ao jogo.' },
        { p: 0.4, fx: { boost: -0.3 }, txt: 'O capitão reparou na tua ausência.' }] },
    ],
  },
];

export const randEventById = (id) => RAND_EVENTS.find((e) => e.id === id);

// Cria a mensagem (o texto fica guardado; as opções e efeitos são lidos da lista acima)
export function makeRandEvent(state) {
  const p = state.player;
  const money = Math.max(2000, Math.round((p.contract?.wage || 500) * 3 / 100) * 100);
  // eventos que envolvem dinheiro só aparecem se o jogador o tiver
  const pool = RAND_EVENTS.filter((x) => !['emprestimo', 'investimento'].includes(x.id) || p.money >= money * 1.5);
  const e = pick(pool);
  const [a, b] = [...TEAMMATES].sort(() => Math.random() - 0.5);
  const ctx = { a: a.charAt(0).toUpperCase() + a.slice(1), b, money: money.toLocaleString('pt-PT') + ' €' };
  return { title: e.title, body: e.body(ctx), data: { ev: 'rand', rid: e.id, amount: money, options: e.options.map(({ id, label }) => ({ id, label })) } };
}

export function resolveRandEvent(state, msg, optId) {
  const p = state.player;
  const e = randEventById(msg.data.rid);
  const opt = e?.options.find((o) => o.id === optId) || e?.options[0];
  if (!opt) return '';
  let r = Math.random(), out = opt.outcomes[opt.outcomes.length - 1];
  for (const o of opt.outcomes) { r -= o.p; if (r <= 0) { out = o; break; } }
  const fx = out.fx;
  const add = (k, v) => { if (v) p[k] = clamp(p[k] + v, 0, 100); };
  add('reputation', fx.rep); add('fans', fx.fans); add('coachRelation', fx.coach);
  if (fx.energy) p.energy = clamp(p.energy + fx.energy, 0, 100);
  if (fx.money) p.money += Math.round(msg.data.amount * fx.money);
  if (fx.wageMoney) p.money += Math.round((p.contract?.wage || 500) * fx.wageMoney);
  if (fx.boost) p.boost = { v: fx.boost };
  if (fx.injury && !p.injury) p.injury = { name: 'Entorse ligeira', weeks: fx.injury, where: 'evento', serious: false };
  if (fx.trait) addTrait(p, fx.trait);
  if (fx.xp === 'key') for (const k of ['rem', 'pas', 'dri', 'def'].sort(() => Math.random() - 0.5).slice(0, 2)) addXp(p, k, 1.2);
  if ((fx.fans || 0) >= 5 || (fx.fans || 0) <= -5) addNews(state, 'jogador', `${p.name}: ${e.title.replace(/^\S+\s/, '')}`, out.txt);
  return out.txt;
}
