// Jogador: atributos, overall, treino, envelhecimento, bens.
import { POSITIONS, ATTR_KEYS, TRAININGS, INTENSITIES } from './data/content.js';
import { itemDef, SHOP_CATS, EFFECT_CAPS } from './data/shop.js';
import { clamp, rand, chance, pick, randInt } from './utils.js';

// Overall = média ponderada pela posição + bónus de "estrela": os atributos principais
// da posição (peso >= 0,15) acima de 80 contam a dobrar (um finalizador de 93 sobe bastante).
// noBonus: média ponderada pura (usada para o teto de evolução, que está na escala do potencial)
export function overall(attrs, pos, noBonus = false) {
  const w = POSITIONS[pos].weights;
  let s = 0, bonus = 0;
  for (const k of ATTR_KEYS) {
    if (!w[k]) continue;
    const v = attrs[k] ?? 50;
    s += w[k] * v;
    if (!noBonus && w[k] >= 0.15 && v > 80) bonus += (v - 80) * 0.18;
  }
  return Math.min(99, s + bonus);
}
export const ovr = (p) => Math.round(overall(p.attrs, p.position));

// ---------- Altura e estrutura física (escolhidas na criação) ----------
// Mais alto: mais cabeceamento e força, menos velocidade e drible. Leve: rápido e ágil; robusto: forte mas mais lento.
export const BUILDS = {
  leve: { name: 'Leve', fx: { vel: 3, dri: 2, res: 2, fis: -4, cab: -1 } },
  normal: { name: 'Normal', fx: {} },
  robusto: { name: 'Robusto', fx: { fis: 5, cab: 1, vel: -3, dri: -2, res: -2 } },
};
export const HEIGHT_MIN = 160;
export const HEIGHT_MAX = 200;
export function bodyModifiers(height = 180, build = 'normal') {
  const d = (clamp(height, HEIGHT_MIN, HEIGHT_MAX) - 180) / 5;
  const m = { cab: 2 * d, fis: 0.8 * d, vel: -1 * d, dri: -0.8 * d };
  for (const [k, v] of Object.entries(BUILDS[build]?.fx || {})) m[k] = (m[k] || 0) + v;
  for (const k of Object.keys(m)) { m[k] = Math.round(m[k]); if (!m[k]) delete m[k]; }
  return m;
}
export function applyBody(p, height, build) {
  p.height = clamp(Math.round(height || 180), HEIGHT_MIN, HEIGHT_MAX);
  p.build = BUILDS[build] ? build : 'normal';
  for (const [k, v] of Object.entries(bodyModifiers(p.height, p.build))) p.attrs[k] = clamp(p.attrs[k] + v, 25, 75);
}

// ---------- Chuteiras do patrocinador ----------
// As melhores marcas dão atributos enquanto o contrato durar (só se descobre ao assinar: vem no email da marca).
export const BOOT_BOOSTS = {
  kicko: { rem: 1 },
  velto: { rem: 1, vel: 1 },
  strix: { rem: 2, dri: 1, vel: 1 },
  aeron: { rem: 3, dri: 2, vel: 2, pas: 1 },
  titan: { rem: 4, dri: 3, vel: 2, pas: 2 },
};
// Mantém o bónus de acordo com as chuteiras que tens agora (tira o antigo, aplica o novo). Devolve o bónus aplicado.
export function syncBootBoost(p, brandCat) {
  const sp = (p.sponsors || []).find((s) => brandCat(s.brandId) === 'chuteiras');
  const want = sp ? sp.brandId : null;
  if ((p.bootBoost?.brandId || null) === want) return null;
  if (p.bootBoost) for (const [k, v] of Object.entries(p.bootBoost.applied || {})) p.attrs[k] = clamp(p.attrs[k] - v, 1, 99);
  p.bootBoost = null;
  if (!want || !BOOT_BOOSTS[want]) return null;
  const applied = {};
  for (const [k, v] of Object.entries(BOOT_BOOSTS[want])) {
    const before = p.attrs[k];
    p.attrs[k] = clamp(before + v, 1, 99);
    applied[k] = p.attrs[k] - before;
  }
  p.bootBoost = { brandId: want, applied };
  return applied;
}

// Atributos iniciais coerentes com a posição e overall alvo
export function initialAttrs(pos, target = 50) {
  const w = POSITIONS[pos].weights;
  const maxW = Math.max(...Object.values(w));
  const attrs = {};
  for (const k of ATTR_KEYS) {
    const rel = (w[k] || 0) / maxW; // 0..1
    attrs[k] = 36 + rel * 22 + rand(-3, 3);
  }
  // normalizar para atingir o overall alvo
  const cur = overall(attrs, pos);
  for (const k of ATTR_KEYS) attrs[k] = clamp(attrs[k] + (target - cur), 25, 99);
  return attrs;
}

// Fases da carreira: formação (16-19) mais difícil, auge (20-27) e declínio a partir dos 28.
// O fator afeta a frieza na finalização, a vantagem dos guarda-redes e o nº de oportunidades.
export const CAREER_PHASES = [
  { max: 17, name: 'Formação', icon: '🌱', f: 0.55, desc: 'Ainda a aprender: poucas oportunidades e pouca frieza à frente da baliza.' },
  { max: 19, name: 'Afirmação', icon: '📈', f: 0.72, desc: 'A ganhar espaço: cada época rende mais do que a anterior.' },
  { max: 21, name: 'Explosão', icon: '🚀', f: 0.9, desc: 'Quase no auge: os golos começam a aparecer com regularidade.' },
  { max: 27, name: 'Auge', icon: '👑', f: 1, desc: 'O melhor momento da carreira: mais oportunidades, mais golos, mais tudo.' },
  { max: 30, name: 'Maturidade', icon: '🧠', f: 0.94, desc: 'Ainda a alto nível, com a experiência a compensar.' },
  { max: 33, name: 'Veterano', icon: '🕰️', f: 0.8, desc: 'O físico começa a pesar: menos oportunidades.' },
  { max: 99, name: 'Final de carreira', icon: '🌅', f: 0.68, desc: 'Os últimos anos: cada golo vale ouro.' },
];
export const careerPhase = (age) => CAREER_PHASES.find((ph) => age <= ph.max);

export function ageFactor(age) {
  // no auge ainda se evolui bem (chegar aos 90+ é possível com uma grande carreira)
  if (age <= 20) return 1;
  if (age <= 23) return 0.9;
  if (age <= 26) return 0.75;
  if (age <= 29) return 0.5;
  if (age <= 31) return 0.25;
  return 0.1;
}

function growthFactor(p, attrVal) {
  // o teto compara o potencial com o overall sem o bónus de elite (o bónus não deve travar a evolução)
  const capOvr = clamp((p.potential + 7 - overall(p.attrs, p.position, true)) / 20, 0.08, 1.1);
  // até 80 igual; acima de 80 a dificuldade cresce mais devagar (de 93 para 96+ em 2-3 épocas)
  const attrF = attrVal <= 65 ? 1 : attrVal <= 80 ? Math.exp(-(attrVal - 65) / 15) : Math.max(0.16, Math.exp(-1) * Math.exp(-(attrVal - 80) / 45));
  return capOvr * attrF;
}

// Efeitos agregados dos bens
// Carro e casa: só o melhor conta (cada carro extra dá +1 de estilo, até +4). Itens avariados não contam.
export function effects(p) {
  const e = { trainXp: 0, injury: 0, recovery: 0, style: 0, sponsor: 0, injuryHeal: 0 };
  const active = (p.items || []).filter((x) => !x.broken).map((x) => itemDef(x.itemId)).filter(Boolean);
  const add = (item) => { for (const [k, v] of Object.entries(item.effects)) e[k] += v; };
  for (const [cat, info] of Object.entries(SHOP_CATS)) {
    const list = active.filter((i) => i.cat === cat);
    if (!list.length) continue;
    if (info.slot) {
      list.sort((a, b) => b.price - a.price);
      add(list[0]);
      if (cat === 'car') e.style += Math.min(4, list.length - 1);
    } else list.forEach(add);
  }
  e.recovery = Math.min(e.recovery, EFFECT_CAPS.recovery);
  e.trainXp = Math.min(e.trainXp, EFFECT_CAPS.trainXp);
  e.injury = Math.max(e.injury, EFFECT_CAPS.injury);
  return e;
}

// Sem pelo menos um dia de Descanso/Recuperação na semana, os treinos intensos contam como normais
export function hasRestDay(plan) {
  return plan.some((d) => TRAININGS[d.type].rest);
}
export function effectivePlan(plan) {
  const ok = hasRestDay(plan);
  return { plan: ok ? plan : plan.map((d) => (d.intensity === 'intensa' ? { ...d, intensity: 'normal' } : d)), capped: !ok && plan.some((d) => d.intensity === 'intensa' && !TRAININGS[d.type].rest) };
}

export function style(p) {
  return clamp(Math.round(effects(p).style + p.reputation * 0.1), 0, 100);
}

export function weeklyUpkeep(p) {
  return livingCost(p) + itemsCost(p);
}

export const livingCost = (p) => 80 + (p.contract ? p.contract.wage * 0.08 : 0);

// Custo semanal dos bens: manutenção (comprados), renda (alugados) ou salário (staff)
export function itemCost(x) {
  if (x.mode === 'aluguer') return x.weekly;
  if (x.mode === 'contrato') return x.upkeep ?? itemDef(x.itemId)?.upkeep ?? 0;
  return x.upkeep ?? itemDef(x.itemId)?.upkeep ?? 0;
}
export function itemsCost(p) {
  return (p.items || []).reduce((s, x) => s + itemCost(x), 0);
}

export function addXp(p, attr, amount) {
  if (amount <= 0) return 0;
  const before = p.attrs[attr];
  // doping: evolução mais rápida enquanto dura a dose
  const gain = amount * growthFactor(p, before) * ((p.doping?.weeks || 0) > 0 ? 1.5 : 1);
  p.attrs[attr] = clamp(before + gain, 1, 99);
  return p.attrs[attr] - before;
}

const BASE_XP = 0.1;

// Resistência: quanto mais alta, menos energia gastam os treinos (99 = ~70% do custo, 50 = custo normal)
export const staminaMult = (p) => clamp(1.3 - ((p.attrs.res ?? 50) / 100) * 0.6, 0.65, 1.15);
export const trainingEnergy = (p, intensity) => Math.round(INTENSITIES[intensity].energy * staminaMult(p));

// Gravações antigas: criar o atributo Resistência
export function ensurePlayer(p) {
  if (p.height == null) { p.height = 180; p.build = 'normal'; }
  if (p.attrs.res == null) p.attrs.res = Math.round(clamp(p.attrs.fis * 0.8 + 10, 30, 95));
}

// Um dia de treino. Devolve resumo.
export function trainDay(p, plan) {
  const t = TRAININGS[plan.type];
  const fx = effects(p);
  const res = { type: plan.type, intensity: plan.intensity, gains: {}, energyBefore: p.energy, injury: null };
  const baseRecovery = 5 + fx.recovery;

  if (p.injury) {
    // lesionado: só recupera. A recuperação (fisioterapia) pode encurtar a lesão.
    p.energy = clamp(p.energy + (t.rest ? t.energy : 8) + baseRecovery, 0, 100);
    res.note = 'Lesionado — só recuperação.';
    if (plan.type === 'recuperacao' && p.injury.weeks > 0 && chance(0.3 + (fx.injuryHeal ? 0.15 : 0))) {
      p.injury.weeks -= 1;
      // lesões longas: muita recuperação pode encurtar ainda mais
      if (p.injury.weeks >= 6 && chance(0.25)) p.injury.weeks -= 1;
      res.note = 'Fisioterapia correu bem: menos tempo de paragem.';
      res.healed = true;
    }
    res.energyAfter = p.energy;
    return res;
  }

  if (t.rest) {
    p.energy = clamp(p.energy + t.energy + baseRecovery, 0, 100);
    if (t.xpMult) {
      for (const [a, share] of Object.entries(t.attrs)) {
        const g = addXp(p, a, BASE_XP * t.xpMult * share * ageFactor(p.age));
        res.gains[a] = (res.gains[a] || 0) + g;
      }
    }
    res.energyAfter = p.energy;
    return res;
  }

  const it = INTENSITIES[plan.intensity];
  const tiredMult = p.energy < 25 ? 0.5 : p.energy < 40 ? 0.75 : 1;
  const xp = BASE_XP * it.xp * (1 + fx.trainXp) * ageFactor(p.age) * tiredMult;
  for (const [a, share] of Object.entries(t.attrs)) {
    const g = addXp(p, a, xp * share);
    res.gains[a] = (res.gains[a] || 0) + g;
  }

  // risco de lesão quando cansado
  let risk = 0;
  if (p.energy < 45) risk = ((45 - p.energy) / 300) * it.injury;
  risk *= Math.max(0.2, 1 + fx.injury);
  if (risk > 0 && chance(risk)) {
    res.injury = injure(p, 'treino');
  }

  p.energy = clamp(p.energy + trainingEnergy(p, plan.intensity) + baseRecovery, 0, 100);
  res.energyAfter = p.energy;
  return res;
}

// Lesões: as leves são comuns, as graves raras. weeks = jogos/semanas de paragem.
export const INJURIES = [
  { name: 'Dor muscular', weeks: [0, 1], weight: 34, training: true },
  { name: 'Pancada no tornozelo', weeks: [0, 1], weight: 18, training: true },
  { name: 'Contratura muscular', weeks: [1, 2], weight: 18, training: true },
  { name: 'Entorse no tornozelo', weeks: [2, 4], weight: 11, training: true },
  { name: 'Distensão na coxa', weeks: [3, 5], weight: 8, training: true },
  { name: 'Lesão no menisco', weeks: [5, 8], weight: 5 },
  { name: 'Rotura muscular', weeks: [6, 10], weight: 3 },
  { name: 'Fratura no pé', weeks: [8, 12], weight: 2 },
  { name: 'Rotura do ligamento cruzado (LCA)', weeks: [20, 34], weight: 1 },
];

// Devolve a lesão. Se for só uma pancada (0 semanas), o jogador não fica de fora.
export function injure(p, where) {
  const fx = effects(p);
  const pool = INJURIES.filter((i) => where !== 'treino' || i.training);
  const total = pool.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  let inj = pool[0];
  for (const i of pool) { r -= i.weight; if (r <= 0) { inj = i; break; } }
  let weeks = randInt(inj.weeks[0], inj.weeks[1]);
  if (fx.injuryHeal && weeks > 1) weeks -= weeks >= 10 ? 3 : 1;
  const out = { name: inj.name, weeks, where, serious: weeks >= 8 };
  if (weeks > 0) p.injury = out;
  return out;
}

// XP de jogo: minutos jogados fazem evoluir atributos-chave da posição
export function matchXp(p, minutes, rating) {
  const w = POSITIONS[p.position].weights;
  const amount = 0.4 * (minutes / 90) * clamp(rating / 6.5, 0.6, 1.5) * ageFactor(p.age);
  for (const k of ATTR_KEYS) addXp(p, k, amount * (w[k] || 0) * 1.6);
  addXp(p, 'res', amount * 0.25); // jogar também dá resistência
  // grandes exibições aumentam o teto do jogador (sobretudo em jovem)
  const af = ageFactor(p.age);
  const cap = Math.min(99, (p.potentialBase || p.potential) + 7);
  if (rating >= 9) p.potential = Math.min(cap, p.potential + 0.3 * af);
  else if (rating >= 8) p.potential = Math.min(cap, p.potential + 0.12 * af);
  else if (rating >= 7.5) p.potential = Math.min(cap, p.potential + 0.04 * af);
}

// Envelhecimento no fim da época
export function ageSeason(p) {
  p.age += 1;
  const changes = {};
  if (p.age >= 30) {
    const base = p.age >= 34 ? 4 : p.age >= 33 ? 3 : p.age >= 32 ? 2 : p.age >= 31 ? 1.5 : 1;
    for (const k of ATTR_KEYS) {
      const mult = k === 'vel' || k === 'fis' ? 1.3 : k === 'pas' || k === 'cab' ? 0.4 : 0.7;
      const loss = base * mult * rand(0.6, 1.3);
      p.attrs[k] = clamp(p.attrs[k] - loss, 20, 99);
      changes[k] = -loss;
    }
  }
  return changes;
}

export function potentialLabel(p) {
  const gap = p.potential - overall(p.attrs, p.position);
  if (p.age >= 30) return 'No auge / em declínio';
  if (gap > 30) return 'Enorme';
  if (gap > 20) return 'Muito alto';
  if (gap > 12) return 'Alto';
  if (gap > 6) return 'Moderado';
  return 'Perto do limite';
}
