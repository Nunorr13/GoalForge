// Separador Notícias
import { app, register, h } from './app.js';
import { NEWS_TYPES } from '../news.js';
import { seasonLabel } from '../season.js';
import { richText } from './inboxui.js';
import { brandLogo } from './logos.js';

export function newsTab(s) {
  const news = s.news || [];
  const f = app.ui.newsFilter || 'todas';
  const list = news.filter((n) => f === 'todas' || n.type === f);
  const html = `<div class="row" style="margin-bottom:12px">
      <button class="btn sm ${f === 'todas' ? 'primary' : ''}" data-action="news-filter" data-f="todas">Todas</button>
      ${Object.entries(NEWS_TYPES).map(([id, t]) => `<button class="btn sm ${f === id ? 'primary' : ''}" data-action="news-filter" data-f="${id}">${t.icon} ${t.label}</button>`).join('')}
    </div>
    <div class="news-list">
      ${list.map((n) => `<article class="news-card ${n.read ? '' : 'new'} t-${n.type}">
        <div class="news-ico">${n.brandId ? brandLogo(n.brandId, 40) : NEWS_TYPES[n.type]?.icon || '📰'}</div>
        <div class="col grow" style="gap:4px">
          <div class="row between"><span class="tiny muted">${NEWS_TYPES[n.type]?.label || ''} · ${seasonLabel(n.year)} · Jornada ${n.week + 1}</span>${n.read ? '' : '<span class="pill g tiny">Nova</span>'}</div>
          <h3 class="news-title">${h(n.title)}</h3>
          <div class="small">${richText(n.body)}</div>
        </div>
      </article>`).join('') || '<p class="muted">Ainda não há notícias. Joga a primeira jornada!</p>'}
    </div>`;
  // marcar como lidas depois de mostrar
  if (news.some((n) => !n.read)) setTimeout(() => { news.forEach((n) => { n.read = true; }); app.save(); }, 0);
  return html;
}

register({
  'news-filter': (d) => { app.ui.newsFilter = d.f; app.render(); },
});
