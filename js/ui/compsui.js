// Separador Competições: lista à esquerda (ligas, taças, Europa, seleções, prémios) e detalhe à direita.
import { app, register, h, badge, clubName } from './app.js';
import { LEAGUES, PROMOTION } from '../data/leagues.js';
import { CUP_DEFS, SUPER_DEFS, EURO_DEFS, NAT_DEFS, COMING_SOON, groupStandings, compInfo, nationOf } from '../comps.js';
import { standings, findFixture, seasonLabel } from '../season.js';
import { compLeaders } from '../stats.js';
import { AWARDS } from '../awards.js';
import { getTeam } from '../data/nations.js';
import { mapSvg, MAP_COUNTRIES, countryOfLeague } from './mapui.js';

const POS_SHORT = { GR: 'GR', PL: 'PL', EXT: 'EXT', MO: 'MO', MC: 'MC', DC: 'DC', LAT: 'LAT' };

function eliminated(comp, teamId) {
  if (comp.champion) return comp.champion !== teamId;
  for (const r of comp.rounds || []) for (const t of r.ties) if (t.played && (t.h === teamId || t.a === teamId) && t.winner !== teamId) return true;
  if (comp.groups && comp.rounds && comp.rounds.length) return !comp.rounds[0].ties.some((t) => t.h === teamId || t.a === teamId);
  return false;
}

// ---------- Tabelas de líderes ----------

function leaderTable(title, icon, rows, valueOf, empty) {
  return `<div class="card"><h3>${icon} ${title}</h3>
    ${rows.length ? `<table class="leaders"><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}">
      <td class="num muted">${i + 1}</td>
      <td><span class="ellipsis"><b>${h(r.name)}</b>${r.me ? ' <span class="pill g tiny">Tu</span>' : ''}</span><span class="tiny muted">${POS_SHORT[r.pos] || r.pos} · ${badge(r.teamId, 12)} ${h(clubName(r.teamId))}</span></td>
      <td class="num"><b>${valueOf(r)}</b></td></tr>`).join('')}</tbody></table>` : `<p class="muted small">${empty}</p>`}
  </div>`;
}

function leadersHtml(s, compId) {
  return leadersFrom(compLeaders(s.world, compId, 10), 'Estatísticas individuais');
}

function leadersFrom(L, title) {
  return `<h3 style="margin-top:16px">${title}</h3>
  <div class="grid leaders-grid">
    ${leaderTable('Melhores marcadores', '⚽', L.goals, (r) => r.g, 'Ainda sem golos.')}
    ${leaderTable('Assistências', '🎯', L.assists, (r) => r.a, 'Ainda sem assistências.')}
    ${leaderTable('Jogos sem sofrer', '🧤', L.cleanSheets, (r) => r.cs, 'Ainda sem jogos sem sofrer.')}
    ${leaderTable('Melhor média', '⭐', L.average, (r) => `${r.avg.toFixed(2)} <span class="tiny muted">(${r.apps}j)</span>`, 'Ainda sem jogos suficientes.')}
  </div>
  <p class="tiny muted">Melhor média: só conta quem jogou pelo menos 20% dos jogos da competição esta época (mínimo atual: ${L.minApps} jogo${L.minApps === 1 ? '' : 's'}).</p>`;
}

// ---------- Detalhe ----------

function lastSeasonLeague(s, lid) {
  const ls = s.world.lastSeason;
  const rows = ls?.tables?.[lid];
  if (!rows) return null;
  const myClub = s.player.contract.clubId;
  const L = ls.leaders[lid] || { goals: [], assists: [], cleanSheets: [], average: [], minApps: 0 };
  return `<div class="card" style="overflow:auto">
      <h2>${leagueIcon(lid)} ${h(compInfo(lid).name)} <span class="muted small">classificação final ${seasonLabel(ls.year)}</span></h2>
      <p class="tiny muted">Estás no defeso: a nova época ainda não começou, por isso vês a classificação final da época passada.</p>
      <table><thead><tr><th>#</th><th>Clube</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GM</th><th class="num">GS</th><th class="num">DG</th><th class="num">Pts</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr class="${r.id === myClub ? 'me' : ''}"><td>${i + 1}${i === 0 ? ' 🏆' : ''}</td><td>${badge(r.id, 18)} ${h(clubName(r.id))}</td><td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td><td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>
    </div>
    ${leadersFrom(L, `Estatísticas finais ${seasonLabel(ls.year)}`)}`;
}

function leagueDetail(s, lid) {
  const w = s.world;
  if (s.phase === 'offseason') { const last = lastSeasonLeague(s, lid); if (last) return last; }
  const league = w.leagues[lid];
  const st = standings(league);
  const myClub = s.player.contract.clubId;
  const n = st.length;
  const promo = PROMOTION.find((r) => r.top === lid || r.bottom === lid);
  const euroSpots = EURO_DEFS.reduce((acc, d) => { acc.push(...Array(d.alloc[lid] || 0).fill(d)); return acc; }, []);
  const zone = (i) => {
    if (promo && promo.top === lid && i >= n - promo.n) return 'z-down';
    if (promo && promo.bottom === lid && i < promo.n) return 'z-up';
    if (euroSpots[i]) return `z-eu${euroSpots[i].tier}`;
    return '';
  };
  const upcoming = [];
  if (w.clubLeague[myClub] === lid) for (let r = w.week; r < Math.min(w.week + 5, league.fixtures.length); r++) { const f = findFixture(w, myClub, r); if (f) upcoming.push({ r, ...f }); }
  return `<div class="card" style="overflow:auto">
      <h2>${leagueIcon(lid)} ${h(compInfo(lid).name)} <span class="muted small">${seasonLabel(w.year)}</span></h2>
      <table><thead><tr><th>#</th><th>Clube</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GM</th><th class="num">GS</th><th class="num">DG</th><th class="num">Pts</th><th class="num">Força</th></tr></thead>
      <tbody>${st.map((r, i) => `<tr class="${r.id === myClub ? 'me' : ''}"><td class="${zone(i)}">${i + 1}</td><td>${badge(r.id, 18)} ${h(clubName(r.id))}</td><td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td><td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td><td class="num muted">${Math.round(w.clubRating[r.id])}</td></tr>`).join('')}</tbody></table>
      <div class="legend tiny muted">
        ${euroSpots.length ? EURO_DEFS.filter((d) => d.alloc[lid]).map((d) => `<span><i class="z-eu${d.tier}"></i>${h(d.name)}</span>`).join('') : ''}
        ${promo && promo.top === lid ? `<span><i class="z-down"></i>Descida (${promo.n})</span>` : ''}
        ${promo && promo.bottom === lid ? `<span><i class="z-up"></i>Subida (${promo.n}, exceto equipas B)</span>` : ''}
      </div>
    </div>
    ${upcoming.length ? `<div class="card" style="margin-top:12px"><h3>Os teus próximos jogos</h3>${upcoming.map((f) => `<div class="row between small" style="margin-bottom:6px"><span class="muted">J${f.r + 1}</span><span>${f.home ? '🏟️' : '✈️'} ${badge(f.opp, 16)} ${h(clubName(f.opp))}</span><span class="muted">${Math.round(w.clubRating[f.opp])}</span></div>`).join('')}</div>` : ''}
    ${leadersHtml(s, lid)}`;
}

const leagueIcon = (lid) => LEAGUES.find((l) => l.id === lid)?.flag || '🏆';

function groupTable(g, highlight) {
  const st = groupStandings(g);
  return `<div class="card group-card"><h3>Grupo ${g.name}</h3><table class="mini"><thead><tr><th></th><th>Equipa</th><th class="num">J</th><th class="num">DG</th><th class="num">Pts</th></tr></thead>
    <tbody>${st.map((r, i) => `<tr class="${highlight.includes(r.id) ? 'me' : ''}"><td class="${i < 2 ? 'z-up' : ''}">${i + 1}</td><td>${badge(r.id, 14)} <span class="ellipsis-inline">${h(clubName(r.id))}</span></td><td class="num">${r.p}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td></tr>`).join('')}</tbody></table></div>`;
}

function tieHtml(t, highlight) {
  const mine = highlight.includes(t.h) || highlight.includes(t.a);
  const side = (id, win) => `<span class="${win ? 'tie-win' : ''}">${badge(id, 14)} ${h(clubName(id))}</span>`;
  return `<div class="tie ${mine ? 'mine' : ''}">${side(t.h, t.winner === t.h)}<b class="tie-score">${t.played ? `${t.gh}-${t.ga}${t.pens ? ' <span class="tiny">(g.p.)</span>' : ''}` : 'vs'}</b>${side(t.a, t.winner === t.a)}</div>`;
}

function cupDetail(s, compId) {
  const w = s.world;
  const c = w.comps?.[compId];
  const info = compInfo(compId);
  if (!c) return `<div class="card"><h2>${info.icon} ${h(info.name)}</h2><p class="muted">Ainda não há edição desta competição.</p></div>`;
  const highlight = [s.player.contract.clubId, nationOf(s)];
  const prev = s.world.lastSeason?.champions?.[compId];
  const status = c.champion ? `🏆 Vencedor: <b>${h(clubName(c.champion))}</b>`
    : c.rounds && c.rounds.length ? `Fase atual: <b>${h(c.rounds[c.rounds.length - 1].name)}</b>` : c.groups ? 'Fase de grupos' : '';
  const weeks = (c.summer ? [] : [...(c.groupWeeks || []), ...((c.rounds || []).map((r) => r.week))]).filter((x) => x >= w.week);
  return `<div class="card"><h2>${info.icon} ${h(c.name)} <span class="muted small">${c.summer ? 'verão' : seasonLabel(w.year)}</span></h2>
      <p>${status}${!c.champion && weeks.length ? ` · próximo jogo na jornada ${Math.min(...weeks) + 1}` : ''}${c.summer ? ' · torneio de verão (jogado antes da nova época)' : ''}</p>
      ${prev && !c.summer ? `<p class="small muted">Vencedor da época passada (${seasonLabel(s.world.lastSeason.year)}): ${badge(prev, 14)} <b>${h(clubName(prev))}</b></p>` : ''}
      ${c.waiting && c.waiting.length && c.rounds.length === 1 ? `<p class="tiny muted">${c.waiting.length} equipas entram diretamente na ronda seguinte.</p>` : ''}
    </div>
    ${c.groups ? `<div class="grid groups-grid" style="margin-top:12px">${c.groups.map((g) => groupTable(g, highlight)).join('')}</div>` : ''}
    ${(c.rounds || []).slice().reverse().map((r) => `<div class="card" style="margin-top:12px"><h3>${h(r.name)}${r.week < 100 ? ` <span class="tiny muted">· jornada ${r.week + 1}</span>` : ''}</h3><div class="ties">${r.ties.map((t) => tieHtml(t, highlight)).join('')}</div></div>`).join('')}
    ${c.type === 'friendly' ? `<div class="card" style="margin-top:12px"><h3>Jogos</h3>${(c.games || []).slice(-20).reverse().map((g) => tieHtml({ ...g, played: true, winner: g.gh > g.ga ? g.h : g.ga > g.gh ? g.a : null }, highlight)).join('') || '<p class="muted small">Ainda sem jogos.</p>'}</div>` : ''}
    ${leadersHtml(s, compId)}`;
}

function awardsDetail(s) {
  const hist = s.world.awardsHistory || [];
  const cell = (w) => (w ? `<b>${h(w.name)}</b>${w.me ? ' <span class="pill g tiny">Tu</span>' : ''}<div class="tiny muted">${w.teamId ? `${badge(w.teamId, 12)} ${h(clubName(w.teamId))} · ` : ''}${h(w.value || '')}</div>` : '<span class="muted">—</span>');
  return `<div class="card"><h2>🏆 Prémios individuais</h2>
      <div class="grid awards-grid">${Object.entries(AWARDS).map(([, a]) => `<div class="award-box"><div class="award-ico">${a.icon}</div><b>${a.name}</b><span class="tiny muted">${a.desc}</span><span class="tiny">+${a.rep} reputação</span></div>`).join('')}</div>
      <p class="tiny muted" style="margin-top:8px">Entregues no fim de cada época a todos os jogadores do mundo (é preciso ter feito pelo menos 20 jogos). A Mega Bola d'Ouro é entregue no fim de cada década (2020-2029, 2030-2039...) ao jogador que mais se destacou nesses anos.</p>
    </div>
    <div class="card" style="margin-top:12px;overflow:auto"><h3>Vencedores</h3>
      ${hist.length ? `<table><thead><tr><th>Época</th>${Object.values(AWARDS).map((a) => `<th>${a.icon} ${a.name}</th>`).join('')}</tr></thead>
      <tbody>${hist.map((e) => `<tr><td>${seasonLabel(e.year)}</td>${Object.keys(AWARDS).map((k) => `<td>${cell(e.winners[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="muted small">Os primeiros prémios são entregues no fim desta época.</p>'}
    </div>`;
}

// Itens (competições) da região escolhida no mapa
function regionItems(s, region) {
  const w = s.world;
  const club = s.player.contract.clubId;
  const nat = nationOf(s);
  const inComp = (c) => c && (c.teams || []).includes(club);
  const outOf = (c) => c && inComp(c) && eliminated(c, club);
  if (region === 'intl') {
    const natComps = Object.values(w.comps || {}).filter((c) => c.national && c.type !== 'friendly');
    return [
      ...EURO_DEFS.map((c) => ({ id: c.id, icon: c.icon, label: c.name, mine: inComp(w.comps?.[c.id]), out: outOf(w.comps?.[c.id]) })),
      ...natComps.map((c) => ({ id: c.id, icon: NAT_DEFS[c.id]?.icon || '🏳️', label: c.name, mine: (c.teams || []).includes(nat) })),
      { id: 'nat_friendly', icon: NAT_DEFS.nat_friendly.icon, label: NAT_DEFS.nat_friendly.name, mine: (w.comps?.nat_friendly?.games || []).some((g) => g.h === nat || g.a === nat) },
      { id: 'awards', icon: '🏆', label: "Bola d'Ouro e prémios" },
      ...COMING_SOON.map((c) => ({ id: c.id, icon: c.icon, label: c.name, soon: true })),
    ];
  }
  const country = MAP_COUNTRIES.find((c) => c.id === region) || MAP_COUNTRIES[0];
  const myLeague = w.clubLeague[club];
  const cup = CUP_DEFS.find((c) => c.id === country.cup);
  const sup = SUPER_DEFS.find((c) => c.cupId === country.cup && w.comps?.[c.id]);
  return [
    ...country.leagues.map((lid) => { const l = LEAGUES.find((x) => x.id === lid); return { id: lid, icon: l.flag, label: l.name, mine: lid === myLeague }; }),
    ...(cup ? [{ id: cup.id, icon: '🏆', label: cup.name, mine: inComp(w.comps?.[cup.id]), out: outOf(w.comps?.[cup.id]) }] : []),
    ...(sup ? [{ id: sup.id, icon: '🛡️', label: sup.name, mine: inComp(w.comps[sup.id]), out: outOf(w.comps[sup.id]) }] : []),
  ];
}

export function compsTab(s) {
  const w = s.world;
  const myCountry = countryOfLeague(w.clubLeague[s.player.contract.clubId])?.id;
  const region = app.ui.country || myCountry || 'pt';
  const items = regionItems(s, region);
  const sel = items.find((i) => i.id === app.ui.comp && !i.soon) || items.find((i) => i.mine && !i.soon) || items.find((i) => !i.soon);
  let detail;
  if (sel.id === 'awards') detail = awardsDetail(s);
  else if (LEAGUES.some((l) => l.id === sel.id)) detail = leagueDetail(s, sel.id);
  else detail = cupDetail(s, sel.id);
  const title = region === 'intl' ? '🌍 Internacional' : MAP_COUNTRIES.find((c) => c.id === region)?.name;
  return `<div class="comps-map">
    <div class="card map-card">${mapSvg({ selected: region === 'intl' ? null : region, mine: myCountry, intl: region === 'intl' })}
      <p class="tiny muted">Clica num país para ver as ligas, a taça e a supertaça, ou em <b>🌍 Internacional</b> para as competições europeias, seleções e prémios. ⚽ = o país onde jogas.</p>
    </div>
    <div class="comp-chips"><b class="chips-title">${h(title || '')}</b>${items.map((i) => `<button class="chip ${i.id === sel.id ? 'sel' : ''} ${i.soon ? 'soon' : ''}" ${i.soon ? 'disabled' : `data-action="comp-open" data-id="${i.id}"`}>${i.icon} ${h(i.label)}${i.soon ? ' <span class="pill tiny">Em breve</span>' : i.mine ? ` <span class="pill ${i.out ? '' : 'g'} tiny">${i.out ? 'Eliminado' : 'Tu'}</span>` : ''}</button>`).join('')}</div>
    <section class="comp-detail">${detail}</section>
  </div>`;
}

register({
  'comp-open': (d) => { app.ui.comp = d.id; app.render(); },
  'map-country': (d) => { app.ui.country = d.id; app.ui.comp = null; app.render(); },
});
