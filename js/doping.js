// Doping: o "Vendedor de substâncias" (staff da loja) vende doses que melhoram o jogador durante algumas semanas.
// Riscos: controlos antidopagem (suspensão de meses a anos) e, mesmo sem usar, o simples contacto com o vendedor
// pode dar escândalo se ele for investigado.
import { inbox } from './inbox.js';
import { addNews } from './news.js';
import { addTrait } from './playstyle.js';
import { clamp, chance, randInt, money } from './utils.js';

export const DEALER_ID = 'dealer';
export const DOSE_WEEKS = 4;
export const DOSE_OVR = 3;        // overall extra nos jogos enquanto dura
export const DOSE_XP = 1.5;       // multiplicador de evolução (treino e jogos)
export const TEST_CHANCE = 0.07;  // por semana sob efeito
export const SCANDAL_CHANCE = 0.012; // por semana com o vendedor contratado

export const hasDealer = (p) => (p.items || []).some((x) => x.itemId === DEALER_ID);
export const isDoped = (p) => (p.doping?.weeks || 0) > 0;
export const doseCost = (p) => Math.max(3000, Math.round(((p.contract?.wage || 0) * 2) / 100) * 100);

export function buyDose(state) {
  const p = state.player;
  if (!hasDealer(p)) return 'Não tens contacto com nenhum vendedor.';
  if (isDoped(p)) return 'Ainda estás sob o efeito da última dose.';
  const cost = doseCost(p);
  if (p.money < cost) return 'Não tens dinheiro suficiente.';
  p.money -= cost;
  p.doping = { weeks: DOSE_WEEKS };
  addTrait(p, 'doping');
  return null;
}

// Castigo: severe = apanhado num controlo; senão, suspensão "por associação" (mais curta)
function ban(state, severe, reason) {
  const p = state.player;
  const weeks = severe ? randInt(26, 104) : randInt(8, 20);
  const months = Math.round(weeks / 4.3);
  p.suspended = Math.max(p.suspended || 0, weeks);
  p.doping = null;
  p.items = p.items.filter((x) => x.itemId !== DEALER_ID);
  p.reputation = clamp(p.reputation - (severe ? 14 : 7), 0, 100);
  p.fans = clamp(p.fans - (severe ? 22 : 12), 0, 100);
  p.coachRelation = clamp(p.coachRelation - (severe ? 25 : 12), 0, 100);
  p.captain = null;
  if (severe) p.sponsors = [];
  addTrait(p, 'dopingBan');
  const dur = months >= 12 ? `${(months / 12).toFixed(months % 12 ? 1 : 0).replace('.', ',')} ano(s)` : `${months} meses`;
  inbox(state, '🧪 Suspenso por doping',
    `${reason}\n\nCastigo: **${dur} de suspensão** (${weeks} jogos)${severe ? ', e todos os patrocinadores rescindiram contigo' : ''}. A tua reputação, os adeptos e o treinador não perdoam.`,
    'info', null, 'Autoridade Antidopagem');
  addNews(state, 'jogador', `Escândalo de doping: ${p.name} suspenso ${dur}`, `**${p.name}** foi suspenso por **${dur}**. ${severe ? 'O controlo antidopagem deu positivo.' : 'O jogador estava ligado a uma rede de venda de substâncias proibidas.'}`);
}

// Chamado no fim de cada semana
export function dopingWeekly(state) {
  const p = state.player;
  if (isDoped(p)) {
    p.doping.weeks--;
    if (chance(TEST_CHANCE)) { ban(state, true, 'O controlo antidopagem depois do último jogo deu **positivo**.'); return; }
    if (p.doping.weeks <= 0) p.doping = null;
  }
  if (hasDealer(p) && chance(SCANDAL_CHANCE)) {
    // o vendedor é investigado: mesmo sem doses tomadas, o teu nome aparece
    if (p.traits?.doping && chance(0.6)) { ban(state, false, 'A polícia desmantelou a rede do teu "vendedor de substâncias" e o teu nome estava na lista de clientes.'); return; }
    p.items = p.items.filter((x) => x.itemId !== DEALER_ID);
    p.reputation = clamp(p.reputation - 5, 0, 100);
    p.fans = clamp(p.fans - 8, 0, 100);
    const fine = Math.max(5000, Math.round(p.money * 0.05 / 100) * 100);
    p.money -= fine;
    inbox(state, '🚨 O teu "vendedor" foi preso',
      `O homem que contrataste foi detido numa operação contra o tráfico de substâncias dopantes. Não há provas de que tenhas usado nada, mas foste multado em **${money(fine)}** e a imprensa caiu-te em cima.`,
      'info', null, 'Autoridade Antidopagem');
    addNews(state, 'jogador', `${p.name} ligado a vendedor de doping`, `O nome de **${p.name}** apareceu na investigação. O jogador nega ter usado substâncias proibidas.`);
  }
}
