// Mensagens: lista à esquerda, email aberto à direita.
import { app, register, h, toast } from './app.js';
import { CLUBS } from '../data/leagues.js';
import { BRANDS } from '../data/content.js';
import { seasonLabel } from '../season.js';
import { repairItem } from '../shop.js';
import { acceptAgent, acceptFirstTeam } from '../career.js';
import { AGENTS } from '../data/content.js';
import { money } from '../utils.js';
import { brandLogo } from './logos.js';

const mailIcon = (m, size) => (m.kind === 'sponsor' && m.data?.brandId ? brandLogo(m.data.brandId, size) : '') || KIND_ICON[m.kind] || '✉️';

// Texto com **destaques** e quebras de parágrafo; valores em € são destacados automaticamente.
export function richText(text) {
  let t = h(text || '');
  t = t.replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>');
  t = t.replace(/(?<![\w>])(-?\d[\d\s.,]*(?:\s?mil|\s?M)?\s?€)(?![^<]*<\/span>)/g, '<span class="hl">$1</span>');
  return t.split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
}
const plain = (text) => (text || '').replace(/\*\*/g, '').replace(/\s+/g, ' ');

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'geral';

const EVENT_SENDERS = {
  entrevista: 'Gabinete de Imprensa', critica: 'Assessoria de Comunicação', festa: 'Colega de equipa',
  caridade: 'Associação Pequenos Craques', lenda: 'Antigo internacional', interview: 'Sala de Imprensa', rand: 'Balneário',
};

export function senderOf(m) {
  if (m.from) return m.from;
  if (m.kind === 'coach') return `Treinador · ${CLUBS[m.data?.club]?.name || 'Clube'}`;
  if (m.kind === 'sponsor') return `${BRANDS.find((b) => b.id === m.data?.brandId)?.name || 'Marca'} · Parcerias`;
  if (m.kind === 'event') return EVENT_SENDERS[m.data?.ev] || 'Contacto';
  if (m.kind === 'repair') return 'Oficina Mecânica Central';
  if (m.kind === 'agent') return AGENTS.find((a) => a.id === m.data?.agentId)?.name || 'Agente';
  return 'GoalForge';
}

function addressOf(m) {
  const from = senderOf(m);
  const [who, org] = from.split(' · ');
  if (m.kind === 'sponsor') return `parcerias@${slug(who)}.com`;
  if (org) return `${slug(who)}@${slug(org)}.clube`;
  return `${slug(from)}@mail.goalforge`;
}

const KIND_ICON = { coach: '🧢', sponsor: '💼', event: '📣', repair: '🔧', agent: '🤝', firstteam: '⬆️', court: '⚖️', info: '✉️' };

function needsAnswer(m) {
  return !m.resolved && ['coach', 'event', 'sponsor', 'repair', 'agent', 'firstteam', 'court'].includes(m.kind);
}

export function sponsorPlansHtml(m) {
  const d = m.data;
  const c = BRANDS.find((b) => b.id === d.brandId)?.controversy || 0;
  return `${c ? `<div class="banner ${c >= 50 ? 'y' : ''}" style="margin:8px 0"><span>⚠️ Patrocínio polémico: <b>${c}% de controvérsia</b>. Paga mais, mas os adeptos não gostam e os clubes de topo ficam de pé atrás.</span></div>` : ''}<div class="plans">${d.plans.map((pl) => `<button class="btn" data-action="sponsor-accept" data-id="${m.id}" data-plan="${pl.id}">${h(pl.label)}<small>${money(pl.total)}/época${pl.upfront ? ` · entrada ${money(pl.total * d.years * pl.upfront)}` : ''}</small></button>`).join('')}
    <button class="btn danger" data-action="msg-reject" data-id="${m.id}">Recusar</button></div>
    <p class="tiny muted" style="margin-top:6px">Expira na jornada ${d.expires + 1}.</p>`;
}

function closingFor(m) {
  switch (m.kind) {
    case 'coach': return 'Conto contigo.';
    case 'sponsor': return 'Ficamos a aguardar a tua resposta. Com os melhores cumprimentos,';
    case 'repair': return 'Podes autorizar a reparação a qualquer momento. Obrigado pela preferência,';
    case 'agent': return 'Fico a aguardar a tua resposta. A proposta é válida por 4 semanas.';
    case 'event': return 'Abraço,';
    default: return 'Com os melhores cumprimentos,';
  }
}

function actionsFor(s, m) {
  if (m.kind === 'sponsor' && !m.resolved) return sponsorPlansHtml(m);
  if (m.kind === 'firstteam' && !m.resolved) return `<div class="row"><button class="btn primary" data-action="firstteam-accept" data-id="${m.id}">⬆️ Aceitar a promoção</button><button class="btn" data-action="msg-reject" data-id="${m.id}">Ficar na equipa B</button></div>`;
  if (m.kind === 'agent' && !m.resolved) return `<div class="row"><button class="btn primary" data-action="agent-accept" data-id="${m.id}">🤝 Aceitar (${Math.round(m.data.commission * 100)}% de comissão)</button><button class="btn danger" data-action="msg-reject" data-id="${m.id}">Recusar</button></div><p class="tiny muted" style="margin-top:6px">Expira na jornada ${m.data.expires + 1}.</p>`;
  if ((m.kind === 'coach' || m.kind === 'event' || m.kind === 'court') && !m.resolved) return `<div class="row"><button class="btn primary" data-action="open-decision" data-id="${m.id}">Responder</button></div>`;
  if (m.kind === 'repair' && !m.resolved) {
    const it = s.player.items.find((x) => x.uid === m.data.uid);
    if (it && it.broken) {
      return `<div class="row"><button class="btn primary" data-action="repair" data-uid="${it.uid}" ${s.player.money < it.repairCost ? 'disabled' : ''}>🔧 Reparar (${money(it.repairCost)})</button>
        <button class="btn" data-action="msg-later" data-id="${m.id}">Mais tarde</button></div>`;
    }
  }
  return '';
}

function emailHtml(s, m) {
  const p = s.player;
  const first = p.name.split(' ')[0];
  const from = senderOf(m);
  const sigName = from.split(' · ')[0];
  const sigOrg = from.split(' · ')[1] || '';
  return `<article class="email">
    <header>
      <h2>${h(m.title)}</h2>
      <div class="email-meta">
        <div class="mail-avatar">${mailIcon(m, 40)}</div>
        <div class="col" style="gap:2px">
          <span><b>${h(from)}</b> <span class="muted">&lt;${addressOf(m)}&gt;</span></span>
          <span class="tiny muted">Para: ${h(p.name)} &lt;${slug(p.name)}@mail.goalforge&gt;</span>
        </div>
        <span class="grow"></span>
        <span class="tiny muted">${seasonLabel(m.year)} · Jornada ${m.week + 1}</span>
      </div>
    </header>
    <div class="email-body">
      <p>Olá ${h(first)},</p>
      ${richText(m.body)}
      <p>${closingFor(m)}</p>
      <p class="signature"><b>${h(sigName)}</b>${sigOrg ? `<br><span class="muted">${h(sigOrg)}</span>` : ''}</p>
      ${m.kind === 'coach' || m.kind === 'info' ? '<p class="tiny muted disclaimer">Esta mensagem e eventuais anexos são confidenciais e destinam-se exclusivamente ao destinatário.</p>' : ''}
    </div>
    ${m.answer ? `<div class="email-answer">↪ ${h(m.answer)}</div>` : ''}
    <footer>${actionsFor(s, m)}</footer>
  </article>`;
}

export function inboxTab(s) {
  const filter = app.ui.msgFilter || 'todas';
  const list = s.inbox.filter((m) => (filter === 'pendentes' ? needsAnswer(m) : true));
  let sel = list.find((m) => m.id === app.ui.msgId) || list[0];
  if (sel && !sel.read) { sel.read = true; app.save(); }
  const pending = s.inbox.filter(needsAnswer).length;
  return `<div class="mail">
    <div class="mail-list card">
      <div class="row between" style="margin-bottom:8px">
        <div class="row">
          <button class="btn sm ${filter === 'todas' ? 'primary' : ''}" data-action="msg-filter" data-f="todas">Todas</button>
          <button class="btn sm ${filter === 'pendentes' ? 'primary' : ''}" data-action="msg-filter" data-f="pendentes">Por responder${pending ? ` (${pending})` : ''}</button>
        </div>
        <button class="btn sm" data-action="msg-read-all" title="Marcar todas como lidas">✓ Lidas</button>
      </div>
      <div class="mail-items">
        ${list.map((m) => `<button class="mail-item ${m === sel ? 'sel' : ''} ${m.read ? '' : 'unread'}" data-action="msg-open" data-id="${m.id}">
          <span class="mail-ico">${mailIcon(m, 26)}</span>
          <span class="col mail-txt">
            <span class="row between"><b class="ellipsis">${h(senderOf(m))}</b><span class="tiny muted">J${m.week + 1}</span></span>
            <span class="ellipsis small">${h(m.title)}</span>
            <span class="ellipsis tiny muted">${h(plain(m.body)).slice(0, 90)}</span>
            ${needsAnswer(m) ? '<span class="pill y tiny">Por responder</span>' : ''}
          </span>
        </button>`).join('') || '<p class="muted small">Sem mensagens.</p>'}
      </div>
    </div>
    <div class="mail-view card">${sel ? emailHtml(s, sel) : '<p class="muted">Seleciona uma mensagem.</p>'}</div>
  </div>`;
}

register({
  'firstteam-accept': (d) => {
    const m = app.state.inbox.find((x) => x.id === d.id);
    if (!m) return;
    acceptFirstTeam(app.state, m);
    app.save(); app.render();
    toast('Promovido à equipa principal!');
  },
  'agent-accept': (d) => {
    const m = app.state.inbox.find((x) => x.id === d.id);
    if (!m) return;
    acceptAgent(app.state, m);
    app.save(); app.render();
    toast(`Agora és representado por ${senderOf(m)}.`);
  },
  'msg-open': (d) => { app.ui.msgId = d.id; app.render(); },
  'msg-filter': (d) => { app.ui.msgFilter = d.f; app.ui.msgId = null; app.render(); },
  'msg-read-all': () => { app.state.inbox.forEach((m) => { m.read = true; }); app.save(); app.render(); },
  'msg-later': (d) => { const m = app.state.inbox.find((x) => x.id === d.id); if (m) { m.resolved = true; m.answer = 'Reparação adiada. Podes repará-lo mais tarde no separador Bens.'; } app.save(); app.render(); },
  repair: (d) => {
    const err = repairItem(app.state, d.uid);
    if (err) toast(err); else { app.save(); app.render(); toast('Reparação feita!'); }
  },
});
