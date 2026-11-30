// Separador Bens: os teus bens + montra do mês (comprar ou alugar)
import { app, register, h, toast, openModal, closeModal } from './app.js';
import { SHOP_CATS, itemDef, rentWeekly, effectText } from '../data/shop.js';
import { pixelArt } from '../pixelart.js';
import { effects, style, weeklyUpkeep, livingCost, itemCost } from '../player.js';
import { buyItem, sellItem, sellValue, spaceUsage } from '../shop.js';
import { money } from '../utils.js';

function breakLabel(d) {
  if (!d.breakChance) return '';
  if (d.breakChance >= 0.07) return '<span class="pill r tiny">⚠ Avaria frequente</span>';
  if (d.breakChance >= 0.03) return '<span class="pill y tiny">🔧 Avaria ocasional</span>';
  return '<span class="pill g tiny">✔ Fiável</span>';
}

function ownedCard(s, x) {
  const d = itemDef(x.itemId);
  if (!d) return '';
  const mode = { compra: 'Comprado', aluguer: 'Alugado', contrato: 'Contratado' }[x.mode];
  const cost = itemCost(x);
  return `<div class="item-card owned ${x.broken ? 'broken' : ''}">
    <div class="item-art">${pixelArt(d.art, 54)}${x.broken ? '<span class="broken-tag">AVARIADO</span>' : ''}</div>
    <div class="col grow" style="gap:4px">
      <div class="row between"><b>${h(d.name)}</b><span class="pill ${x.mode === 'compra' ? 'g' : x.mode === 'aluguer' ? 'y' : ''} tiny">${mode}</span></div>
      <span class="tiny muted">${effectText(d)}</span>
      ${spaceLine(d)}
      <span class="tiny">${cost ? `${money(cost)}/sem. ${x.mode === 'aluguer' ? '(renda)' : x.mode === 'contrato' ? '(salário)' : '(manutenção)'}` : 'Sem custos semanais'}</span>
      <div class="row">
        ${x.broken ? `<button class="btn sm primary" data-action="repair" data-uid="${x.uid}" ${s.player.money < x.repairCost ? 'disabled' : ''}>🔧 Reparar ${money(x.repairCost)}</button>` : ''}
        <button class="btn sm danger" data-action="sell-ask" data-uid="${x.uid}">${x.mode === 'compra' ? `Vender (${money(sellValue(x))})` : x.mode === 'aluguer' ? 'Devolver' : 'Dispensar'}</button>
      </div>
    </div>
  </div>`;
}

// Os teus bens separados pelas categorias da loja, em grelha compacta (5 por linha)
function ownedByCat(s) {
  const groups = {};
  for (const x of s.player.items) {
    const d = itemDef(x.itemId);
    if (d) (groups[d.cat] = groups[d.cat] || []).push(x);
  }
  return Object.entries(SHOP_CATS).filter(([cat]) => groups[cat]).map(([cat, info]) => `<h3 style="margin-top:12px">${info.icon} ${info.name} <span class="tiny muted">(${groups[cat].length})</span></h3>
    <div class="item-grid owned-grid">${groups[cat].map((x) => ownedCard(s, x)).join('')}</div>`).join('');
}

// Espaço de uma casa (equipamentos de treino e carros)
const spaceLine = (d) => (d.space ? `<span class="tiny space-info">🏋️ ${d.space.gym} equipamento(s) · 🚗 ${d.space.car} carro(s)</span>` : '');

// Compara com o que o jogador já tem, para não haver confusões (só conta o melhor carro/casa, ginásio por níveis)
function compareNote(s, d) {
  const owned = s.player.items.map((x) => ({ x, def: itemDef(x.itemId) })).filter((o) => o.def);
  if (d.line) {
    const same = owned.filter((o) => o.def.line === d.line);
    if (!same.length) return '';
    const best = same.sort((a, b) => b.def.tier - a.def.tier)[0].def;
    return best.tier < d.tier
      ? `<div class="cmp-note up">⬆️ Seria um upgrade em relação ao teu ${h(best.name)} atual!</div>`
      : `<div class="cmp-note same">Já tens um nível igual ou superior (${h(best.name)}).</div>`;
  }
  if (!SHOP_CATS[d.cat]?.slot) return '';
  const cur = owned.filter((o) => o.def.cat === d.cat && !o.x.broken).sort((a, b) => b.def.price - a.def.price)[0]?.def;
  if (!cur) return d.cat === 'house' ? '<div class="cmp-note up">⬆️ Seria um upgrade em relação à residência do clube!</div>' : '';
  const diff = Object.entries(d.effects).map(([k, v]) => [k, v - (cur.effects[k] || 0)]).filter(([, v]) => v);
  const diffTxt = diff.map(([k, v]) => (k === 'style' ? `${v > 0 ? '+' : ''}${v} carisma` : k === 'recovery' ? `${v > 0 ? '+' : ''}${v} energia/dia` : '')).filter(Boolean).join(', ');
  if (d.price > cur.price) {
    let warn = '';
    if (d.cat === 'house') {
      const u = spaceUsage(s.player);
      if (d.space.gym < u.gym || d.space.car < u.car) warn = ` ⚠️ Só cabem ${d.space.gym} equipamento(s) e ${d.space.car} carro(s) — tens ${u.gym} e ${u.car}.`;
    }
    return `<div class="cmp-note up">⬆️ Seria um upgrade em relação ${d.cat === 'house' ? 'à tua casa' : 'ao teu carro'} atual (${h(cur.name)})!${diffTxt ? ` ${diffTxt}.` : ''}${warn}</div>`;
  }
  return d.cat === 'car'
    ? `<div class="cmp-note same">Não substitui o teu ${h(cur.name)}: só conta o melhor carro (este daria +1 de carisma como carro extra).</div>`
    : `<div class="cmp-note same">Não é um upgrade: só conta a melhor casa (${h(cur.name)}).</div>`;
}

function offerCard(s, o) {
  const d = itemDef(o.itemId);
  if (!d) return '';
  const p = s.player;
  const staff = d.cat === 'staff';
  const rent = rentWeekly(o.price);
  const weeksToBuy = rent ? Math.ceil(o.price / rent) : 0;
  return `<div class="item-card ${o.discount ? 'promo' : ''}">
    <div class="item-art">${pixelArt(d.art, 54)}${o.discount ? `<span class="promo-tag">-${o.discount}%</span>` : ''}</div>
    <div class="col grow" style="gap:4px">
      <b>${h(d.name)}</b>
      <span class="tiny muted">${effectText(d)}</span>
      ${spaceLine(d)}
      ${compareNote(s, d)}
      <div class="row">${breakLabel(d)}${d.requires ? '<span class="pill tiny">Substitui o nível anterior</span>' : ''}</div>
      ${staff
        ? `<span class="small">Salário: <b>${money(o.upkeep)}/sem.</b></span>
           <div class="row"><button class="btn sm primary" data-action="buy" data-id="${d.id}" data-mode="contrato" ${p.money < o.upkeep ? 'disabled' : ''}>Contratar</button></div>`
        : `<span class="small">${o.discount ? `<s class="muted">${money(Math.round(o.price / (1 - o.discount / 100)))}</s> ` : ''}<b>${money(o.price)}</b>${o.upkeep ? ` <span class="tiny muted">+ ${money(o.upkeep)}/sem.</span>` : ''}</span>
           <div class="row">
             <button class="btn sm primary" data-action="buy" data-id="${d.id}" data-mode="compra" ${p.money < o.price ? 'disabled' : ''}>Comprar</button>
             <button class="btn sm" data-action="buy" data-id="${d.id}" data-mode="aluguer" ${p.money < rent ? 'disabled' : ''} title="Pagas ${money(rent)} por semana. Ao fim de ~${weeksToBuy} semanas já pagaste o preço de compra.">Alugar ${money(rent)}/sem.</button>
           </div>`}
    </div>
  </div>`;
}

function spaceHtml(p) {
  const u = spaceUsage(p);
  const slot = (used, max, icon) => Array.from({ length: Math.max(max, used) }, (_, i) => `<span class="slot ${i < used ? (i < max ? 'on' : 'over') : ''}">${icon}</span>`).join('');
  return `<div class="card space-card">
    <div><b>🏠 ${u.space.house ? h(u.space.house) : 'Residência do clube'}</b><div class="tiny muted">O espaço em casa limita os equipamentos de treino e os carros.</div></div>
    <div class="space-row"><span class="small">🏋️ Equipamentos ${u.gym}/${u.space.gym}</span><span class="slots">${slot(u.gym, u.space.gym, '■')}</span></div>
    <div class="space-row"><span class="small">🚗 Garagem ${u.car}/${u.space.car}</span><span class="slots">${slot(u.car, u.space.car, '■')}</span></div>
  </div>`;
}

export function shopTab(s) {
  const p = s.player;
  const fx = effects(p);
  const sh = s.shop;
  const left = Math.max(0, sh.nextWeek - s.world.week);
  const byCat = {};
  for (const o of sh.offers) {
    const d = itemDef(o.itemId);
    if (d) (byCat[d.cat] = byCat[d.cat] || []).push(o);
  }
  return `<div class="card shop-summary">
    <div class="kv"><span>Dinheiro</span><b>${money(p.money)}</b><span>Custo de vida</span><b>${money(livingCost(p))}/sem.</b><span>Bens, rendas e staff</span><b>${money(weeklyUpkeep(p) - livingCost(p))}/sem.</b></div>
    <div class="kv"><span>Carisma</span><b>${style(p)}/100</b><span>Bónus de treino</span><b>+${Math.round(fx.trainXp * 100)}%</b><span>Energia extra/dia</span><b>+${fx.recovery}</b><span>Risco de lesão</span><b>${Math.round(fx.injury * 100)}%</b></div>
    <div class="col" style="gap:6px;max-width:300px">
      <span class="small"><b>Comprar</b> — pagas tudo de uma vez, só manutenção depois. Podes revender (60%), mas as avarias são por tua conta.</span>
      <span class="small"><b>Alugar</b> — pagas por semana, sem gastar as poupanças. Mais caro a longo prazo, mas as avarias ficam com a empresa.</span>
    </div>
  </div>

  ${spaceHtml(p)}
  <h2 style="margin-top:16px">Os teus bens (${p.items.length})</h2>
  ${p.items.length ? ownedByCat(s) : '<p class="muted small">Ainda não tens nada. Começa por algo que te ajude a treinar ou a recuperar.</p>'}

  <div class="row between" style="margin-top:18px">
    <h2 style="margin:0">🛍️ Montra do mês</h2>
    <span class="pill">🔄 Renova ${left <= 1 ? 'na próxima jornada' : `daqui a ${left} jornadas`}</span>
  </div>
  <p class="small muted">A seleção muda todos os meses e no início de cada época. Se gostares de alguma coisa, não esperes muito.</p>
  ${Object.entries(SHOP_CATS).map(([cat, info]) => byCat[cat] ? `<h3 style="margin-top:12px">${info.icon} ${info.name}</h3><div class="item-grid">${byCat[cat].map((o) => offerCard(s, o)).join('')}</div>` : '').join('')}
  ${sh.offers.length ? '' : '<p class="muted">Esgotado! Volta no próximo mês.</p>'}`;
}

register({
  buy: (d) => {
    const def = itemDef(d.id);
    const err = buyItem(app.state, d.id, d.mode);
    if (err) { toast(err); return; }
    app.save(); app.render();
    toast(d.mode === 'aluguer' ? `${def.name} alugado!` : d.mode === 'contrato' ? `${def.name} contratado!` : `${def.name} comprado!`);
  },
  'sell-ask': (d) => {
    const x = app.state.player.items.find((i) => i.uid === d.uid);
    const def = x && itemDef(x.itemId);
    if (!def) return;
    const what = x.mode === 'compra' ? `Vender por ${money(sellValue(x))}?` : x.mode === 'aluguer' ? 'Devolver o item e parar de pagar a renda?' : 'Terminar o contrato?';
    openModal(`<h2>${h(def.name)}</h2><p>${what}</p><div class="row" style="margin-top:12px">
      <button class="btn danger" data-action="sell-confirm" data-uid="${x.uid}">Confirmar</button><button class="btn" data-action="close-modal">Cancelar</button></div>`);
  },
  'sell-confirm': (d) => {
    closeModal();
    const x = app.state.player.items.find((i) => i.uid === d.uid);
    const def = x && itemDef(x.itemId);
    const err = sellItem(app.state, d.uid);
    if (err) { toast(err, 4500); return; }
    app.save(); app.render();
    if (def) toast(x.mode === 'compra' ? `${def.name} vendido.` : `${def.name}: contrato terminado.`);
  },
});
