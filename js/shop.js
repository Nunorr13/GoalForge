// Loja: montra que muda todos os meses, comprar vs alugar, avarias e reparações.
import { CATALOG, SHOWCASE, itemDef, rentWeekly, RESIDENCE_SPACE } from './data/shop.js';
import { inbox } from './inbox.js';
import { addNews } from './news.js';
import { uid, chance, rand, money, shuffle } from './utils.js';

export const owns = (p, itemId) => (p.items || []).some((x) => x.itemId === itemId);

// Espaço disponível = o da melhor casa que tens (comprada ou alugada), ou a residência do clube
export function spaceOf(items) {
  let best = { ...RESIDENCE_SPACE, house: null };
  for (const x of items) {
    const d = itemDef(x.itemId);
    if (d && d.cat === 'house' && d.space && d.space.gym + d.space.car > best.gym + best.car) best = { ...d.space, house: d.name };
  }
  return best;
}
export const countCat = (items, cat) => items.filter((x) => itemDef(x.itemId)?.cat === cat).length;
export const spaceUsage = (p) => ({ space: spaceOf(p.items), gym: countCat(p.items, 'gym'), car: countCat(p.items, 'car') });
const qty = (n, cat) => `${n} ${cat === 'gym' ? (n === 1 ? 'equipamento de treino' : 'equipamentos de treino') : (n === 1 ? 'carro' : 'carros')}`;

// Migração de gravações antigas (p.owned) + inicialização
export function ensureShop(state) {
  const p = state.player;
  if (!p.items) {
    p.items = (p.owned || []).map((id) => {
      const d = itemDef(id);
      if (!d) return null;
      return { uid: uid(), itemId: id, mode: d.cat === 'staff' ? 'contrato' : 'compra', paid: d.price, upkeep: d.upkeep, broken: false };
    }).filter(Boolean);
    delete p.owned;
  }
  if (!state.news) state.news = [];
  if (!state.shop) refreshShop(state, true);
}

function available(p, item) {
  if (owns(p, item.id)) return false;
  if (item.requires && !owns(p, item.requires)) return false;
  if (item.line) {
    // não mostrar níveis inferiores aos que já tens
    const higherOwned = CATALOG.some((o) => o.line === item.line && o.tier > item.tier && owns(p, o.id));
    if (higherOwned) return false;
  }
  return true;
}

export function refreshShop(state, silent = false) {
  const p = state.player;
  const budget = Math.max(p.money, 4000);
  const offers = [];
  for (const [cat, n] of Object.entries(SHOWCASE)) {
    const pool = shuffle(CATALOG.filter((i) => i.cat === cat && available(p, i)));
    const weighted = pool.map((i) => {
      const cost = i.price || i.upkeep * 20;
      const w = cost <= budget * 1.5 ? 3 : cost <= budget * 6 ? 1.6 : 0.5;
      return { i, key: Math.random() * w };
    }).sort((a, b) => b.key - a.key).slice(0, n);
    for (const { i } of weighted) {
      const mult = rand(0.92, 1.1);
      offers.push({ itemId: i.id, price: Math.round((i.price * mult) / 50) * 50, upkeep: Math.round((i.upkeep * (i.price ? 1 : mult)) / 10) * 10, discount: 0 });
    }
  }
  // 1-2 promoções
  const promoPool = shuffle(offers.filter((o) => o.price > 0));
  const nPromo = chance(0.5) ? 2 : 1;
  for (const o of promoPool.slice(0, nPromo)) {
    o.discount = [10, 15, 20, 25, 30][Math.floor(Math.random() * 5)];
    o.price = Math.round((o.price * (1 - o.discount / 100)) / 50) * 50;
    if (!silent) {
      const d = itemDef(o.itemId);
      addNews(state, 'promocao', `Promoção: ${d.name} com -${o.discount}%`,
        `Só este mês: **${d.name}** por **${money(o.price)}**. Também disponível para aluguer.`);
    }
  }
  state.shop = { offers, year: state.world.year, week: state.world.week, nextWeek: state.world.week + 4 };
}

export function shopNeedsRefresh(state) {
  const sh = state.shop;
  return !sh || sh.year !== state.world.year || state.world.week >= sh.nextWeek;
}

export function buyItem(state, itemId, mode) {
  const p = state.player;
  const offer = state.shop.offers.find((o) => o.itemId === itemId);
  const d = itemDef(itemId);
  if (!offer || !d) return 'Este item já não está na montra.';
  if (owns(p, itemId)) return 'Já tens isto.';
  // espaço em casa: equipamentos de treino e garagem
  if (d.cat === 'gym' || d.cat === 'car') {
    const after = p.items.filter((x) => !(d.line && itemDef(x.itemId)?.line === d.line));
    const space = spaceOf(after);
    if (countCat(after, d.cat) >= space[d.cat]) {
      return `Não tens espaço: ${space.house ? `a tua casa (${space.house})` : 'a residência do clube'} só tem espaço para ${qty(space[d.cat], d.cat)}. Muda para uma casa maior ou vende algo primeiro.`;
    }
  }
  let entry;
  if (d.cat === 'staff') {
    if (p.money < offer.upkeep) return 'Precisas de pelo menos uma semana de salário em caixa.';
    p.money -= offer.upkeep;
    entry = { uid: uid(), itemId, mode: 'contrato', upkeep: offer.upkeep, broken: false };
  } else if (mode === 'aluguer') {
    const weekly = rentWeekly(offer.price);
    if (p.money < weekly) return 'Dinheiro insuficiente para a primeira semana de aluguer.';
    p.money -= weekly;
    entry = { uid: uid(), itemId, mode: 'aluguer', weekly, broken: false };
  } else {
    if (p.money < offer.price) return 'Dinheiro insuficiente.';
    p.money -= offer.price;
    entry = { uid: uid(), itemId, mode: 'compra', paid: offer.price, upkeep: d.upkeep, broken: false };
  }
  // linha (ex.: ginásio): substitui o nível anterior, que é vendido a 60%
  let refund = 0;
  if (d.line) {
    for (const x of p.items.filter((x) => itemDef(x.itemId)?.line === d.line)) {
      if (x.mode === 'compra') refund += Math.round((x.paid || 0) * 0.6);
    }
    p.items = p.items.filter((x) => itemDef(x.itemId)?.line !== d.line);
    p.money += refund;
  }
  p.items.push(entry);
  state.shop.offers = state.shop.offers.filter((o) => o.itemId !== itemId);
  return null;
}

export function sellValue(x) {
  if (x.mode !== 'compra') return 0;
  return Math.round((x.paid || 0) * (x.broken ? 0.4 : 0.6));
}

export function sellItem(state, itemUid) {
  const p = state.player;
  const x = p.items.find((i) => i.uid === itemUid);
  if (!x) return 'Item não encontrado.';
  if (itemDef(x.itemId)?.cat === 'house') {
    const after = p.items.filter((i) => i.uid !== itemUid);
    const space = spaceOf(after);
    for (const cat of ['gym', 'car']) {
      if (countCat(after, cat) > space[cat]) return `Sem esta casa só ficas com espaço para ${qty(space[cat], cat)} e tens ${countCat(after, cat)}. Vende ou devolve alguns primeiro.`;
    }
  }
  p.money += sellValue(x);
  p.items = p.items.filter((i) => i.uid !== itemUid);
  for (const m of state.inbox) if (m.kind === 'repair' && m.data.uid === itemUid) { m.resolved = true; m.answer = 'Item vendido.'; }
  return null;
}

export function repairItem(state, itemUid) {
  const p = state.player;
  const x = p.items.find((i) => i.uid === itemUid);
  if (!x || !x.broken) return 'Nada para reparar.';
  if (p.money < x.repairCost) return 'Dinheiro insuficiente para a reparação.';
  p.money -= x.repairCost;
  x.broken = false;
  for (const m of state.inbox) if (m.kind === 'repair' && m.data.uid === itemUid) { m.resolved = true; m.answer = `Reparado por ${money(x.repairCost)}.`; }
  return null;
}

// Uma vez por semana: avarias e renovação da montra
export function shopWeekly(state) {
  const p = state.player;
  for (const x of p.items) {
    const d = itemDef(x.itemId);
    if (!d || !d.breakChance || x.broken) continue;
    if (!chance(d.breakChance)) continue;
    if (x.mode === 'aluguer') {
      inbox(state, `${d.name}: substituição`, `O teu **${d.name}** avariou, mas como é alugado a empresa trocou-o por outro igual **sem custos**. É uma das vantagens do aluguer.`, 'info', null, 'Rent & Drive · Apoio ao cliente');
      continue;
    }
    x.broken = true;
    x.repairCost = Math.max(300, Math.round(((x.paid || d.price) * rand(0.04, 0.1)) / 10) * 10);
    inbox(state, `Avaria: ${d.name}`,
      `O teu **${d.name}** deu entrada na oficina. Enquanto não for reparado **não conta para o teu carisma**. Orçamento da reparação: **${money(x.repairCost)}**.`,
      'repair', { uid: x.uid }, 'Oficina Mecânica Central');
  }
  // sem dinheiro: o aluguer ou contrato mais caro é cancelado por falta de pagamento
  if (p.money < 0) {
    const recurring = p.items.filter((x) => x.mode !== 'compra').sort((a, b) => (b.weekly || b.upkeep || 0) - (a.weekly || a.upkeep || 0));
    const x = recurring[0];
    if (x) {
      const d = itemDef(x.itemId);
      p.items = p.items.filter((i) => i.uid !== x.uid);
      inbox(state, `${d.name}: contrato cancelado`,
        `Como a tua conta está **com saldo negativo**, ${x.mode === 'aluguer' ? `o aluguer do **${d.name}** foi cancelado e o item recolhido` : `o **${d.name}** deixou de trabalhar para ti`}. Controla as despesas no separador Bens.`,
        'info', null, x.mode === 'aluguer' ? 'Rent & Drive · Cobranças' : 'Agência de Staff');
    }
  }
  if (shopNeedsRefresh(state)) {
    refreshShop(state);
    addNews(state, 'promocao', 'Novidades na loja', 'A montra foi renovada com **novos artigos** para este mês. Passa pelo separador Bens.');
  }
}
