// Separador Competições: lista à esquerda (ligas, taças, Europa, seleções, prémios) e detalhe à direita.
import { app, register, h, badge, clubName, openModal } from './app.js';
import { LEAGUES, PROMOTION } from '../data/leagues.js';
import { CUP_DEFS, SUPER_DEFS, EURO_DEFS, NAT_DEFS, COMING_SOON, groupStandings, compInfo, nationOf } from '../comps.js';
import { standings, findFixture, seasonLabel } from '../season.js';
import { compLeaders } from '../stats.js';
import { AWARDS } from '../awards.js';
import { imgFor } from '../images.js';
import { getTeam } from '../data/nations.js';
import { mapSvg, MAP_COUNTRIES, countryOfLeague, INTL_REGIONS, MAP_REGIONS, regionOfCountry } from './mapui.js';

const POS_SHORT = { GR: 'GR', PL: 'PL', EXT: 'EXT', MO: 'MO', MC: 'MC', DC: 'DC', LAT: 'LAT' };

function eliminated(comp, teamId) {
  if (comp.champion) return comp.champion !== teamId;
  for (const r of comp.rounds || []) for (const t of r.ties) if (t.played && (t.h === teamId || t.a === teamId) && t.winner !== teamId) return true;
  if (comp.groups && comp.rounds && comp.rounds.length) return !(comp.seeds || []).includes(teamId) && !comp.rounds.some((r) => r.ties.some((t) => t.h === teamId || t.a === teamId));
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
  return `<div class="card has-info" style="overflow:auto">${infoBtn(lid)}
      <h2>${leagueIcon(lid)} ${h(compInfo(lid).name)} <span class="muted small">classificação final ${seasonLabel(ls.year)}</span></h2>
      <p class="tiny muted">Estás no defeso: a nova época ainda não começou, por isso vês a classificação final da época passada.</p>
      <table><thead><tr><th>#</th><th>Clube</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">GM</th><th class="num">GS</th><th class="num">DG</th><th class="num">Pts</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr class="${r.id === myClub ? 'me' : ''}"><td>${i + 1}${i === 0 ? ' 🏆' : ''}</td><td>${badge(r.id, 18)} ${h(clubName(r.id))}</td><td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td><td class="num">${r.gf}</td><td class="num">${r.ga}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>
    </div>
    ${leadersFrom(L, `Estatísticas finais ${seasonLabel(ls.year)}`)}`;
}

// Botão ℹ️: histórico de todas as épocas (top 3 da liga / pódio da taça)
const infoBtn = (id) => `<button class="info-btn" data-action="comp-history" data-id="${id}" title="Histórico: top 3 de todas as épocas" aria-label="Ver histórico">i</button>`;

function historyModal(s, id) {
  const list = (s.world.compHistory?.[id] || []).slice().sort((a, b) => b.year - a.year);
  const info = compInfo(id);
  const p = s.player;
  // clube do jogador em cada época (para destacar)
  const myClubs = {};
  for (const x of p.history || []) (myClubs[x.year] = myClubs[x.year] || new Set()).add(x.clubId);
  (myClubs[s.world.year] = myClubs[s.world.year] || new Set()).add(p.contract.clubId);
  const nat = nationOf(s);
  const isLeague = LEAGUES.some((l) => l.id === id);
  const cell = (tid, y, extra = '') => {
    if (!tid) return '<td class="muted">—</td>';
    const mine = myClubs[y]?.has(tid) || tid === nat;
    return `<td class="${mine ? 'hist-me' : ''}">${badge(tid, 16)} ${h(clubName(tid))}${extra}${mine ? ' <span class="pill g tiny">Tu</span>' : ''}</td>`;
  };
  const rows = list.map((e) => {
    const mineRow = e.top.some((t) => t && (myClubs[e.year]?.has(t) || t === nat)) || (e.semis || []).some((t) => myClubs[e.year]?.has(t) || t === nat);
    const third = isLeague ? cell(e.top[2], e.year, e.pts ? ` <span class="tiny muted">${e.pts[2]} pts</span>` : '')
      : `<td>${(e.semis || []).map((t) => `${badge(t, 14)} ${h(clubName(t))}${myClubs[e.year]?.has(t) || t === nat ? ' <span class="pill g tiny">Tu</span>' : ''}`).join('<br>') || '<span class="muted">—</span>'}</td>`;
    return `<tr class="${mineRow ? 'me' : ''} ${e.real ? 'hist-real' : ''}"><td>${seasonLabel(e.year)}${e.real ? ' <span class="tiny muted" title="Vida real">📜</span>' : ''}</td>${cell(e.top[0], e.year, isLeague && e.pts ? ` <span class="tiny muted">${e.pts[0]} pts</span>` : '')}${cell(e.top[1], e.year, isLeague && e.pts ? ` <span class="tiny muted">${e.pts[1]} pts</span>` : '')}${third}</tr>`;
  }).join('');
  openModal(`<div class="row between"><h2>${info.icon} ${h(info.name)} · histórico</h2><button class="btn sm" data-action="close-modal">✕</button></div>
    ${list.length ? `<div style="overflow:auto"><table><thead><tr><th>Época</th><th>🥇 ${isLeague ? 'Campeão' : 'Vencedor'}</th><th>🥈 ${isLeague ? '2.º lugar' : 'Finalista'}</th><th>🥉 ${isLeague ? '3.º lugar' : 'Meias-finais'}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="tiny muted">Linhas destacadas: épocas em que o teu clube (ou a tua seleção) ficou no pódio. 📜 = vida real (2016/17 a 2025/26).</p>`
    : '<p class="muted">Ainda não há épocas terminadas desta competição. O histórico começa a ser guardado no fim de cada época.</p>'}`, 'wide');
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
  return `<div class="card has-info" style="overflow:auto">${infoBtn(lid)}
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

// Tabela única da fase de liga (36 equipas): verde = oitavos, amarelo = play-off
function leaguePhaseTable(c, highlight) {
  const st = groupStandings(c.groups[0]);
  const zone = (i) => (i < 8 ? 'z-up' : i < 24 ? 'z-po' : '');
  return `<div class="card" style="margin-top:12px;overflow:auto"><h3>Fase de liga</h3>
    <table><thead><tr><th>#</th><th>Equipa</th><th class="num">J</th><th class="num">V</th><th class="num">E</th><th class="num">D</th><th class="num">DG</th><th class="num">Pts</th></tr></thead>
    <tbody>${st.map((r, i) => `<tr class="${highlight.includes(r.id) ? 'me' : ''}"><td class="${zone(i)}">${i + 1}</td><td>${badge(r.id, 16)} ${h(clubName(r.id))}</td><td class="num">${r.p}</td><td class="num">${r.w}</td><td class="num">${r.d}</td><td class="num">${r.l}</td><td class="num">${r.gd > 0 ? '+' : ''}${r.gd}</td><td class="num"><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>
    <div class="legend tiny muted"><span><i class="z-up"></i>1.º-8.º: oitavos de final</span><span><i class="z-po"></i>9.º-24.º: play-off (duas mãos)</span><span>25.º-36.º: eliminados</span></div>
  </div>`;
}

function tieHtml(t, highlight) {
  const mine = highlight.includes(t.h) || highlight.includes(t.a);
  const side = (id, win) => `<span class="${win ? 'tie-win' : ''}">${badge(id, 14)} ${h(clubName(id))}</span>`;
  const legs = t.leg1 ? `<span class="tiny muted tie-legs">1.ª mão ${t.leg1.gh}-${t.leg1.ga}${t.leg2 ? ` · 2.ª mão ${t.leg2.ga}-${t.leg2.gh}` : ''}${t.played ? ' · agregado' : ''}</span>` : '';
  const score = t.played ? `${t.gh}-${t.ga}${t.pens ? ' <span class="tiny">(g.p.)</span>' : ''}` : t.leg1 ? `${t.leg1.gh}-${t.leg1.ga}` : 'vs';
  return `<div class="tie ${mine ? 'mine' : ''}">${side(t.h, t.winner === t.h)}<b class="tie-score">${score}${legs}</b>${side(t.a, t.winner === t.a)}</div>`;
}

function cupDetail(s, compId) {
  const w = s.world;
  const c = w.comps?.[compId];
  const info = compInfo(compId);
  if (!c) return `<div class="card has-info">${infoBtn(compId)}<h2>${info.icon} ${h(info.name)}</h2><p class="muted">Ainda não há edição desta competição.</p></div>`;
  const highlight = [s.player.contract.clubId, nationOf(s)];
  const prev = s.world.lastSeason?.champions?.[compId];
  const status = c.champion ? `🏆 Vencedor: <b>${h(clubName(c.champion))}</b>`
    : c.rounds && c.rounds.length ? `Fase atual: <b>${h(c.rounds[c.rounds.length - 1].name)}</b>` : c.format === 'league' ? 'Fase de liga' : c.groups ? 'Fase de grupos' : '';
  const weeks = (c.summer ? [] : [...(c.groupWeeks || []), ...((c.rounds || []).flatMap((r) => (r.week2 != null ? [r.week, r.week2] : [r.week])))]).filter((x) => x >= w.week);
  return `<div class="card has-info">${c.type === 'friendly' ? '' : infoBtn(compId)}<h2>${info.icon} ${h(c.name)} <span class="muted small">${c.summer ? 'verão' : seasonLabel(w.year)}</span></h2>
      <p>${status}${!c.champion && weeks.length ? ` · próximo jogo na jornada ${Math.min(...weeks) + 1}` : ''}${c.summer ? ' · torneio de verão (jogado antes da nova época)' : ''}</p>
      ${prev && !c.summer ? `<p class="small muted">Vencedor da época passada (${seasonLabel(s.world.lastSeason.year)}): ${badge(prev, 14)} <b>${h(clubName(prev))}</b></p>` : ''}
      ${c.waiting && c.waiting.length && c.rounds.length === 1 ? `<p class="tiny muted">${c.waiting.length} equipas entram diretamente na ronda seguinte.</p>` : ''}
    </div>
    ${(c.qualifying || []).length ? `<details class="card quals" style="margin-top:12px"><summary><b>🎟️ Pré-eliminatórias</b> <span class="tiny muted">(jogadas no verão)</span></summary>
      ${c.qualifying.map((q) => `<h3 style="margin-top:10px">${h(q.name)}</h3>${q.rounds.map((r) => `<p class="small muted" style="margin:6px 0 2px">${h(r.name)}</p><div class="ties">${r.ties.map((t) => tieHtml(t, highlight)).join('')}</div>`).join('')}`).join('')}
    </details>` : ''}
    ${c.format === 'league' ? leaguePhaseTable(c, highlight) : c.groups ? `<div class="grid groups-grid" style="margin-top:12px">${c.groups.map((g) => groupTable(g, highlight)).join('')}</div>` : ''}
    ${(c.rounds || []).slice().reverse().map((r) => `<div class="card" style="margin-top:12px"><h3>${h(r.name)}${r.week < 100 ? ` <span class="tiny muted">· ${r.legs === 2 ? `duas mãos: jornadas ${r.week + 1} e ${r.week2 + 1}` : `jornada ${r.week + 1}`}</span>` : ''}</h3><div class="ties">${r.ties.map((t) => tieHtml(t, highlight)).join('')}</div></div>`).join('')}
    ${c.type === 'friendly' ? `<div class="card" style="margin-top:12px"><h3>Jogos</h3>${(c.games || []).slice(-20).reverse().map((g) => tieHtml({ ...g, played: true, winner: g.gh > g.ga ? g.h : g.ga > g.gh ? g.a : null }, highlight)).join('') || '<p class="muted small">Ainda sem jogos.</p>'}</div>` : ''}
    ${leadersHtml(s, compId)}`;
}

function awardsDetail(s) {
  const hist = s.world.awardsHistory || [];
  const cell = (w) => (w ? `<b>${h(w.name)}</b>${w.me ? ' <span class="pill g tiny">Tu</span>' : ''}<div class="tiny muted">${w.teamId ? `${badge(w.teamId, 12)} ${h(clubName(w.teamId))} · ` : ''}${h(w.value || '')}</div>` : '<span class="muted">—</span>');
  return `<div class="card"><h2>🏆 Prémios individuais</h2>
      <div class="grid awards-grid">${Object.entries(AWARDS).map(([k, a]) => `<div class="award-box"><div class="award-ico">${imgFor('award', k) ? `<img class="trophy-img" src="${h(imgFor('award', k))}" alt="">` : a.icon}</div><b>${a.name}</b><span class="tiny muted">${a.desc}</span><span class="tiny">+${a.rep} reputação</span></div>`).join('')}</div>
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
  const intl = INTL_REGIONS.find((r) => r.id === region);
  if (intl) {
    // competições continentais da região; as seleções europeias ficam na Europa; amigáveis, prémios e Mundial em todas
    const natComps = Object.values(w.comps || {}).filter((c) => c.national && c.type !== 'friendly' && (intl.region === 'eu' || c.worldCup));
    return [
      ...EURO_DEFS.filter((c) => (c.region || 'eu') === intl.region).map((c) => ({ id: c.id, icon: c.icon, label: c.name, mine: inComp(w.comps?.[c.id]), out: outOf(w.comps?.[c.id]) })),
      ...natComps.map((c) => ({ id: c.id, icon: NAT_DEFS[c.id]?.icon || '🏳️', label: c.name, mine: (c.teams || []).includes(nat) })),
      ...(w.comps?.club_wc ? [{ id: 'club_wc', icon: '🌐', label: w.comps.club_wc.name, mine: inComp(w.comps.club_wc), out: outOf(w.comps.club_wc) }] : []),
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
  const intl = INTL_REGIONS.find((r) => r.id === region);
  const title = intl ? `${intl.icon} ${intl.label}` : MAP_COUNTRIES.find((c) => c.id === region)?.name;
  // região do mapa: a escolhida nos separadores, senão a do país/competição selecionado
  const mapRegion = app.ui.mapRegion || (intl ? intl.region : regionOfCountry(region)) || 'eu';
  const flagOf = (c) => LEAGUES.find((l) => l.id === c.leagues[0])?.flag || '🏳️';
  const countries = MAP_COUNTRIES.filter((c) => (c.region || 'eu') === mapRegion).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  return `<div class="comps-map">
    <div class="card map-card">
      <div class="map-tabs" role="tablist">${MAP_REGIONS.map((r) => `<button class="map-tab ${mapRegion === r.id ? 'sel' : ''}" role="tab" aria-selected="${mapRegion === r.id}" data-action="map-region" data-r="${r.id}">${r.icon} ${r.label}</button>`).join('')}</div>
      ${mapSvg({ selected: intl ? null : region, mine: myCountry, region: mapRegion })}
      <div class="country-chips keep-scroll">${countries.map((c) => `<button class="cchip ${c.id === region ? 'sel' : ''} ${c.id === myCountry ? 'mine' : ''}" data-action="map-country" data-id="${c.id}">${flagOf(c)} ${h(c.name)}</button>`).join('')}</div>
      <div class="intl-buttons">${INTL_REGIONS.map((r) => `<button class="btn intl-btn ${region === r.id ? 'sel' : ''}" data-action="map-country" data-id="${r.id}">${r.icon} ${r.label}</button>`).join('')}</div>
      <p class="tiny muted">Escolhe a região nos separadores e clica num país (no mapa ou na lista) para ver as ligas, a taça e a supertaça. Os botões de baixo abrem as competições continentais, seleções e prémios. ⚽ = o país onde jogas.</p>
    </div>
    <div class="comp-chips"><b class="chips-title">${h(title || '')}</b>${items.map((i) => `<button class="chip ${i.id === sel.id ? 'sel' : ''} ${i.soon ? 'soon' : ''}" ${i.soon ? 'disabled' : `data-action="comp-open" data-id="${i.id}"`}>${i.icon} ${h(i.label)}${i.soon ? ' <span class="pill tiny">Em breve</span>' : i.mine ? ` <span class="pill ${i.out ? '' : 'g'} tiny">${i.out ? 'Eliminado' : 'Tu'}</span>` : ''}</button>`).join('')}</div>
    <section class="comp-detail">${detail}</section>
  </div>`;
}

register({
  'comp-open': (d) => { app.ui.comp = d.id; app.render(); },
  'comp-history': (d) => historyModal(app.state, d.id),
  'map-country': (d) => { app.ui.country = d.id; app.ui.comp = null; app.ui.mapRegion = regionOfCountry(d.id) || INTL_REGIONS.find((r) => r.id === d.id)?.region || app.ui.mapRegion; app.render(); },
  'map-region': (d) => { app.ui.mapRegion = d.r; app.render(); },
});
