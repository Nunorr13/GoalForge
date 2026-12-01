// Ecrã de jogo e momentos decisivos interativos
import { app, register, h, badge, clubName, ratingTag, toast } from './app.js';
import { getTeam } from '../data/nations.js';
import { compInfo } from '../comps.js';
import { ROLES } from '../data/content.js';
import {
  GOAL_W, GOAL_H, advanceTo, finalizeMatch, resolveShot, shotSigma, resolvePass, passOdds,
  resolveDribble, dribbleOdds, resolveTackle, tackleOdds, resolveAerial, aerialOdds, crossOdds, resolveCross, runOdds, resolveRun,
  tieLevel, playExtraTime, startShootout, shootoutScore, nextKickSide, isPlayerKick, aiKick, resolvePenalty, aimRadius,
} from '../match.js';
import { afterGame, endWeek, afterSummerGame, seasonRounds } from '../career.js';
import { createMatch as newMatch } from '../match.js';
import { goalFlash, playWhistle } from './fx.js';
import { checkBlocking } from './screens.js';
import { clamp, rand, randInt, chance } from '../utils.js';

const TICK_MS = 80;
let timer = null;
let timing = null; // estado do minijogo do carrinho

// Conversão metros -> coordenadas SVG da baliza
const X0 = 60, X1 = 792, TOP = 70, GROUND = 314, PPM = 100;
const sx = (x) => X0 + x * PPM;
const sy = (y) => GROUND - y * PPM;

function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

function pendingMoments(m) {
  const redAt = m.stats.red ? m.stats.redMinute : 999;
  return m.moments.filter((x) => !x.done && x.minute <= redAt);
}

function startTimer() {
  stopTimer();
  timer = setInterval(tick, TICK_MS);
}

function tick() {
  const s = app.state;
  const m = s && s.match;
  if (!m || s.phase !== 'match' || m.active || m.etPending || m.etOver || m.shootout) { stopTimer(); return; }
  const next = pendingMoments(m)[0];
  const nextMinute = m.minute + 1;
  if (next && nextMinute >= next.minute) {
    advanceTo(s, m, next.minute);
    openMoment(m, next);
    stopTimer();
    app.save(); app.render();
    return;
  }
  if (nextMinute === 46 && !m.htShown) { m.htShown = true; m.feed.push({ minute: 45, text: '⏸️ Intervalo', team: 'info' }); }
  advanceTo(s, m, nextMinute);
  if (nextMinute >= 90) { endMatch(); return; }
  updateLive(m);
}

// Deteta golos novos (ambas as equipas) e festeja
function checkGoals(m) {
  if (!m._seen) m._seen = { us: 0, them: 0 };
  const lastOf = (team) => [...m.feed].reverse().find((f) => f.team === team && f.big);
  const clean = (t) => (t || '').replace(/^⚽\s*/, '').replace(/^GOLO!?\s*/i, '');
  if (m.score.us > m._seen.us) goalFlash(true, clean(lastOf('us')?.text));
  else if (m.score.them > m._seen.them) goalFlash(false, clean(lastOf('them')?.text));
  m._seen = { us: m.score.us, them: m.score.them };
}

function updateLive(m) {
  checkGoals(m);
  const sb = document.getElementById('sb-score');
  if (!sb) { app.render(); return; }
  sb.textContent = `${m.home ? m.score.us : m.score.them} - ${m.home ? m.score.them : m.score.us}`;
  document.getElementById('sb-min').textContent = `${m.minute}'`;
  document.getElementById('feed').innerHTML = feedHtml(m);
}

function endMatch() {
  stopTimer();
  playWhistle();
  const s = app.state;
  const m = s.match;
  // eliminatória empatada no fim dos 90': prolongamento (e depois penáltis)
  if (!m.extraTime && !m.shootout && tieLevel(s, m)) {
    advanceTo(s, m, 90);
    m.etPending = true;
    app.save(); app.render();
    return;
  }
  m.etOver = false;
  finalizeMatch(s, m);
  s.phase = 'postmatch';
  app.save(); app.render();
}

function openMoment(m, mo) {
  const opp = clubName(m.oppId);
  let intro = {
    remate: 'Recebes a bola à entrada da área, com espaço. Clica na baliza para escolher onde rematar!',
    longe: 'A bola sobra para ti a uns 25 metros da baliza. Arriscas o remate de longe? Clica na baliza!',
    cabeca: 'Canto para a tua equipa! Ganhas a posição na área... Clica para onde queres cabecear!',
    drible: `Arrancas com a bola e tens um defesa do ${opp} pela frente. O que fazes?`,
    passe: 'Tens a bola no meio-campo. Um colega está livre perto de ti e o avançado desmarca-se nas costas da defesa.',
    defesa: `Contra-ataque do ${opp}! O avançado vem lançado na tua direção.`,
    corte: `Cruzamento perigoso do ${opp} para a tua área!`,
    cruzamento: 'Chegas à linha de fundo com espaço para cruzar. Escolhe a zona da área e acerta no tempo do cruzamento!',
    desmarcacao: `Vês espaço nas costas da defesa do ${opp}! Arriscas a corrida? Cuidado com o fora de jogo.`,
  }[mo.type];
  const stage = mo.type === 'remate' || mo.type === 'cabeca' || mo.type === 'longe' ? 'shoot' : 'choose';
  if (mo.hard && ['remate', 'cabeca', 'longe', 'drible', 'desmarcacao'].includes(mo.type)) intro = `🔒 Lance disputado: ${intro.charAt(0).toLowerCase()}${intro.slice(1)} (há um defesa em cima de ti — mais difícil de finalizar)`;
  m.active = { type: mo.type, stage, kind: mo.type === 'cabeca' ? 'cabeca' : mo.type === 'longe' ? 'longe' : 'remate', intro, minute: mo.minute, fresh: true };
  if (mo.type === 'cruzamento') {
    // três zonas, cada uma com marcação diferente; pelo menos uma está livre
    const d = [randInt(0, 3), randInt(0, 3), randInt(0, 3)];
    d[randInt(0, 2)] = randInt(0, 1);
    m.active.zones = [{ name: '1.º poste', defenders: d[0] }, { name: 'Marca de penálti', defenders: d[1] }, { name: '2.º poste', defenders: d[2] }];
  }
  m.feed.push({ minute: mo.minute, text: `⚡ MOMENTO DECISIVO — ${{ remate: 'oportunidade de remate', longe: 'remate de longe', cabeca: 'cabeceamento', drible: 'um contra um', passe: 'decisão de passe', defesa: 'lance defensivo', corte: 'bola aérea na área', cruzamento: 'cruzamento', desmarcacao: 'desmarcação nas costas' }[mo.type]}`, team: 'moment' });
}

function closeMoment(m, text, good) {
  const a = m.active;
  a.stage = 'result';
  a.outcome = text;
  a.good = good;
  const mo = m.moments.find((x) => !x.done && x.minute === a.minute);
  if (mo) { mo.done = true; mo.result = text; mo.good = good; }
  m.feed.push({ minute: a.minute, text: `${good ? '✅' : '❌'} ${text}`, team: good ? 'us' : 'them-soft' });
}

// ---------- Render ----------

function feedHtml(m) {
  return [...m.feed].reverse().map((f) => `<div class="${f.big ? 'big' : ''} ${f.team === 'them' ? 'them' : ''} ${f.team === 'moment' ? 'moment' : ''}"><span class="m">${f.minute}'</span>${h(f.text)}</div>`).join('') || '<div class="muted">O jogo vai começar...</div>';
}

function scoreboard(m) {
  const homeId = m.home ? m.clubId : m.oppId, awayId = m.home ? m.oppId : m.clubId;
  const ci = compInfo(m.compId || m.fx.leagueId);
  return `<div class="comp-label">${ci.icon} ${h(ci.name)} · ${h(m.roundName || `Jornada ${m.round + 1}`)}${m.fx && m.fx.neutral ? ' · campo neutro' : ''}</div>
  <div class="scoreboard">
    <div class="team">${badge(homeId, 40)} ${h(clubName(homeId))}</div>
    <div><div class="score" id="sb-score">${m.home ? m.score.us : m.score.them} - ${m.home ? m.score.them : m.score.us}</div><div class="minute" id="sb-min">${m.minute}'</div></div>
    <div class="team away">${h(clubName(awayId))} ${badge(awayId, 40)}</div>
  </div>`;
}

export function renderMatchScreen() {
  const s = app.state;
  const m = s.match;
  if (s.phase === 'prematch') return prematch(s, m);
  if (s.phase === 'postmatch') return postmatch(s, m);
  const moment = m.etPending || m.etOver ? extraTimeHtml(s, m) : m.shootout ? shootoutHtml(s, m) : m.active ? momentHtml(s, m) : '';
  return `<div class="shell">
    ${scoreboard(m)}
    <div class="grid side-grid" style="margin-top:14px">
      <div>${moment || `<div class="card center"><p class="muted">${m.stats.red ? '🟥 Foste expulso: vês o resto do jogo no balneário e a equipa joga com 10.' : m.lineup.minIn !== null && m.minute < m.lineup.minIn ? `Estás no banco. Entras aos ${m.lineup.minIn}'.` : m.lineup.minIn === null ? 'Não estás em campo neste jogo.' : m.minute >= m.lineup.minOut ? 'Foste substituído. O jogo decorre...' : 'O jogo decorre...'}</p>
        <button class="btn" data-action="m-skip">⏩ Avançar</button></div>`}</div>
      <div class="card"><h3>Relato</h3><div class="feed" id="feed">${feedHtml(m)}</div></div>
    </div>
  </div>`;
}

function prematch(s, m) {
  const p = s.player;
  const L = m.lineup;
  const msg = {
    titular: `<p class="green"><b>Estás no onze inicial!</b>${L.minOut < 90 ? ' O treinador pode tirar-te na segunda parte se estiveres cansado.' : ''}</p>`,
    suplente: `<p class="yellow"><b>Começas no banco.</b> O treinador vai lançar-te por volta dos ${L.minIn}'.</p>`,
    banco: '<p class="red"><b>Ficas no banco</b> e não deves entrar hoje.</p>',
    lesionado: '<p class="red"><b>Estás lesionado</b> e vês o jogo da bancada.</p>',
    castigado: '<p class="red"><b>Estás castigado</b> por expulsão.</p>',
  }[L.status];
  const injured = s.lastWeek && s.lastWeek.find((d) => d.injury);
  const lw = s.lastWeek || [];
  const gains = {};
  for (const d of lw) for (const [k, v] of Object.entries(d.gains || {})) gains[k] = (gains[k] || 0) + v;
  return `<div class="shell">
    ${scoreboard(m)}
    <div class="grid g2" style="margin-top:14px">
      <div class="card">
        <h3>Antes do jogo · ${m.fx.kind === 'league' ? `Jornada ${m.round + 1}/${seasonRounds(s)}` : h(compInfo(m.compId).name)}</h3>
        ${(s.weekQueue || []).length ? `<p class="small yellow">⚠ Esta semana ainda tens mais ${s.weekQueue.length} jogo(s) depois deste (${s.weekQueue.map((f) => h(compInfo(f.compId).name)).join(', ')}). Gere a energia!</p>` : ''}
        ${injured ? `<p class="red">🚑 Lesionaste-te no treino de ${injured.day}: ${h(injured.injury.name)}.</p>` : ''}
        ${msg}
        <div class="kv">
          <span>Energia</span><b class="${p.energy >= 65 ? 'green' : p.energy >= 45 ? 'yellow' : 'red'}">${Math.round(p.energy)}%</b>
          <span>Força das equipas</span><b>${Math.round(m.teamRating)} vs ${Math.round(m.oppRating)}</b>
          <span>Momentos decisivos</span><b>${m.moments.length}</b>
          <span>O teu papel</span><b>${ROLES[p.contract.role].name}</b>
        </div>
        <button class="btn primary big" style="margin-top:14px" data-action="m-start">⚽ Começar jogo</button>
      </div>
      <div class="card"><h3>Resumo dos treinos</h3>
        ${lw.map((d) => `<div class="row between small" style="margin-bottom:4px"><span>${d.day}</span><span class="muted">${Math.round(d.energyBefore)}% → ${Math.round(d.energyAfter)}%</span></div>`).join('')}
        <div class="row" style="margin-top:8px">${Object.entries(gains).filter(([, v]) => v > 0.005).map(([k, v]) => `<span class="pill g">${k.toUpperCase()} +${v.toFixed(2)}</span>`).join('')}</div>
      </div>
    </div>
  </div>`;
}

function postmatch(s, m) {
  const p = s.player;
  const st = m.stats;
  const res = m.result === 'V' ? '<span class="green">Vitória</span>' : m.result === 'D' ? '<span class="red">Derrota</span>' : '<span class="yellow">Empate</span>';
  const played = m.rating !== null;
  return `<div class="shell">
    ${scoreboard(m)}
    <div class="grid g2" style="margin-top:14px">
      <div class="card center">
        <h2>${res}</h2>
        ${m.extraTime ? '<p class="small muted">Após prolongamento</p>' : ''}
        ${m.pens ? `<p class="${m.pens.winner === m.clubId ? 'green' : 'red'}"><b>${m.pens.winner === m.clubId ? 'Vitória nos penáltis' : 'Derrota nos penáltis'}${m.pens.score ? ` (${m.pens.score})` : ''}${m.pens.winner === m.clubId ? '!' : '.'}</b></p>` : ''}
        ${m.knockout && m.qualified !== undefined ? `<p class="small ${m.qualified ? 'green' : 'red'}">${m.qualified ? `✅ Apurado — ${h(m.roundName)} ultrapassada` : `❌ Eliminado da ${h(compInfo(m.compId).name)}`}</p>` : ''}
        ${played ? `<p class="muted">A tua nota</p><div class="big-rating ${ratingTag(m.rating).match(/r-\w+/)[0]}">${m.rating.toFixed(1)}</div>
          <p class="small muted" style="margin-top:8px">${m.minutesPlayed} minutos jogados</p>` : '<p class="muted">Não jogaste.</p>'}
        ${m.injury ? (m.injury.weeks > 0 ? `<p class="red">🚑 Lesão: ${h(m.injury.name)} (${m.injury.weeks} sem. de paragem)</p>` : `<p class="yellow">🩹 ${h(m.injury.name)} — sem gravidade, podes jogar.</p>`) : ''}
        ${st.red ? `<p class="red">🟥 Foste expulso (${h(st.redReason || 'vermelho direto')}) — ${(st.redBan || 1) === 1 ? 'falhas o próximo jogo' : `${st.redBan} jogos de castigo`}${m.national ? ' pela seleção' : ''}.</p>` : ''}
        <button class="btn primary big" style="margin-top:12px" data-action="m-continue">Continuar →</button>
      </div>
      <div class="card"><h3>Estatísticas</h3>
        <div class="kv">
          <span>Golos</span><b>${st.goals}</b><span>Assistências</span><b>${st.assists}</b>
          <span>Remates (à baliza)</span><b>${st.shots} (${st.shotsOn})</b><span>Passes-chave</span><b>${st.keyPasses}</b>
          <span>Desarmes</span><b>${st.tackles}</b><span>Duelos aéreos ganhos</span><b>${st.aerials}</b>
          <span>Cartões</span><b>${st.yellow ? '🟨'.repeat(st.yellow) : ''}${st.red ? '🟥' : ''}${!st.yellow && !st.red ? '–' : ''}</b>
          <span>Energia no fim</span><b>${Math.round(p.energy)}%</b>
        </div>
        <h3 style="margin-top:12px">Momentos decisivos</h3>
        ${m.moments.map((x) => `<p class="small">${x.good ? '✅' : x.done ? '❌' : '⏭️'} ${x.minute}' — ${h(x.result || 'Não aconteceu')}</p>`).join('') || '<p class="small muted">Nenhum.</p>'}
      </div>
    </div>
  </div>`;
}

function momentHtml(s, m) {
  const a = m.active;
  let inner = '';
  if (a.stage === 'shoot' || (a.stage === 'result' && a.shot)) inner = shotHtml(s, m, a);
  else if (a.stage === 'choose') inner = chooseHtml(s, m, a);
  else if (a.stage === 'timing') inner = timingHtml(s, m, a);
  const res = a.stage === 'result' ? `<div class="outcome ${a.good ? 'green' : 'red'}" style="${a.shot ? 'animation: pop .3s .55s both' : ''}">${h(a.outcome)}</div>
    <button class="btn primary" data-action="m-resume" style="${a.shot ? 'animation: pop .3s .6s both' : ''}">Continuar jogo →</button>` : '';
  return `<div class="moment-box" style="${a.fresh ? '' : 'animation:none'}">
    <div class="row between"><h2>⚡ Momento decisivo · ${a.minute}'</h2><span class="pill y">${{ remate: 'Remate', cabeca: 'Cabeceamento', drible: 'Um contra um', passe: 'Passe', defesa: 'Defesa', corte: 'Bola aérea', cruzamento: 'Cruzamento', desmarcacao: 'Desmarcação' }[a.type]}</span></div>
    <p>${h(a.intro)}</p>
    ${inner}
    ${res}
  </div>`;
}

// Membros do guarda-redes: cada braço/perna roda à volta do ombro/anca (animados com transições CSS)
function GK_LIMB(id, x, y, rot, kind) {
  const arm = kind === 'arm';
  return `<g class="gk-limb" id="gk-${id}" style="transform: translate(${x}px, ${y}px) rotate(${rot}deg)">
    <path d="M0,0 L0,${arm ? 32 : 66}" stroke="${arm ? '#f5c542' : '#d9a27a'}" stroke-width="${arm ? 11 : 12}" stroke-linecap="round"/>
    ${arm ? '<circle cy="39" r="8.5" fill="#fff" stroke="#bbb" stroke-width="1.5"/>' : '<path d="M-6,46 L-6,66" stroke="#fff" stroke-width="12" stroke-linecap="round"/><ellipse cx="2" cy="74" rx="10" ry="5.5" fill="#111"/>'}
  </g>`;
}

function goalSvg(a) {
  // rede
  let net = '';
  for (let x = X0 + 30; x < X1; x += 30) net += `<line x1="${x}" y1="${TOP}" x2="${x}" y2="${GROUND}" />`;
  for (let y = TOP + 30; y < GROUND; y += 30) net += `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" />`;
  const shot = a.shot;
  return `<svg class="goal-svg" id="goal-svg" viewBox="0 0 852 400" xmlns="http://www.w3.org/2000/svg" aria-label="Baliza: clica para rematar">
    <rect x="0" y="0" width="852" height="${GROUND}" fill="#16261d"/>
    <rect x="0" y="${GROUND}" width="852" height="${400 - GROUND}" fill="#2f7a3f"/>
    <rect x="0" y="${GROUND + 30}" width="852" height="30" fill="#2a6e39"/>
    <g class="net" id="net" stroke="#ffffff22" stroke-width="1.5">${net}</g>
    <rect x="${X0 - 8}" y="${TOP - 8}" width="8" height="${GROUND - TOP + 8}" fill="#f4f4f4"/>
    <rect x="${X1}" y="${TOP - 8}" width="8" height="${GROUND - TOP + 8}" fill="#f4f4f4"/>
    <rect x="${X0 - 8}" y="${TOP - 8}" width="${X1 - X0 + 16}" height="8" fill="#f4f4f4"/>
    <g class="gk" id="gk" style="transform: translate(426px, 228px) rotate(0deg)">
      <g class="gk-inner idle" id="gk-inner">
        ${GK_LIMB('legL', -9, 8, 6, 'leg')}${GK_LIMB('legR', 9, 8, -6, 'leg')}
        <rect x="-20" y="0" width="40" height="17" rx="6" fill="#222"/>
        <rect x="-22" y="-54" width="44" height="62" rx="11" fill="#f5c542"/>
        <path d="M-22,-30 L22,-30" stroke="#d9a520" stroke-width="3"/>
        <text x="0" y="-16" text-anchor="middle" font-size="16" font-weight="900" fill="#7a5a00" font-family="system-ui">1</text>
        ${GK_LIMB('armL', -18, -46, 58, 'arm')}${GK_LIMB('armR', 18, -46, -58, 'arm')}
        <rect x="-5" y="-60" width="10" height="8" fill="#c98f66"/>
        <circle cx="0" cy="-71" r="15" fill="#d9a27a"/>
        <path d="M-15,-74 Q-14,-90 0,-89 Q14,-90 15,-74 Q8,-82 0,-82 Q-8,-82 -15,-74 Z" fill="#2a1c12"/>
      </g>
    </g>
    <g id="blocker" class="blocker" style="opacity:0; transform: translate(426px, 330px)">
      <circle cx="0" cy="-58" r="12" fill="#c98f66"/><rect x="-16" y="-46" width="32" height="44" rx="8" fill="#c8102e"/>
      <path d="M-14,-40 L-34,-14 M14,-40 L34,-14" stroke="#c8102e" stroke-width="9" stroke-linecap="round"/>
      <path d="M-8,-2 L-22,34 M8,-2 L24,30" stroke="#1d1d1d" stroke-width="10" stroke-linecap="round"/>
    </g>
    <g id="aim" style="display:none" pointer-events="none">
      <circle id="aim-sigma" r="40" fill="#f5c54222" stroke="#f5c542" stroke-dasharray="6 5" stroke-width="2"/>
      <circle r="5" fill="#f5c542"/>
    </g>
    <g class="ball" id="ball" style="transform: translate(426px, 372px) scale(1)">
      <circle r="15" fill="#fff" stroke="#111" stroke-width="2"/>
      <path d="M0,-6 L6,-2 L4,5 L-4,5 L-6,-2 Z" fill="#111"/>
    </g>
    ${shot ? `<g pointer-events="none" opacity=".85">
      ${shot.r ? `<circle cx="${sx(shot.target.x)}" cy="${sy(shot.target.y)}" r="${(shot.r * PPM).toFixed(1)}" fill="#f5c54214" stroke="#f5c542" stroke-dasharray="6 5" stroke-width="1.5"/>` : ''}
      <circle cx="${sx(shot.target.x)}" cy="${sy(shot.target.y)}" r="5" fill="#f5c542"/>
      <path d="M${sx(shot.actual.x) - 7},${sy(shot.actual.y) - 7} l14,14 m0,-14 l-14,14" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    </g>` : ''}
  </svg>`;
}

function shotHtml(s, m, a) {
  const sigma = shotSigma(s, m, a.kind);
  const tip = sigma < 0.45 ? 'Tens boa precisão: podes arriscar os cantos.' : sigma < 0.7 ? 'Precisão média: os cantos são arriscados.' : 'Pouca precisão: aponta mais para dentro da baliza.';
  return `${goalSvg(a)}
    ${a.stage === 'shoot' ? `<p class="tiny muted center">O círculo amarelo mostra a tua margem de erro (depende do remate/cabeceamento, cansaço e pressão). ${tip} O guarda-redes tenta adivinhar o lado.</p>` : ''}`;
}

// ---------- Prolongamento e penáltis ----------

function aggText(s, m) {
  const f = m.fx;
  if (f.leg !== 2) return '';
  const t = s.world.comps[f.compId]?.rounds?.[f.ri]?.ties?.[f.ti];
  if (!t || !t.leg1) return '';
  const us = t.h === m.clubId ? t.leg1.gh + (m.home ? m.score.them : m.score.us) : t.leg1.ga + (m.home ? m.score.us : m.score.them);
  const them = t.h === m.clubId ? t.leg1.ga + (m.home ? m.score.us : m.score.them) : t.leg1.gh + (m.home ? m.score.them : m.score.us);
  return ` (agregado ${us}-${them})`;
}

function extraTimeHtml(s, m) {
  if (m.etPending) {
    return `<div class="moment-box center">
      <h2>⏱️ Fim dos 90 minutos</h2>
      <p>A eliminatória está empatada${h(aggText(s, m))}. Há <b>prolongamento</b> — e, se continuar empatado, <b>penáltis</b>.</p>
      <button class="btn primary big" data-action="m-et">Jogar o prolongamento →</button>
    </div>`;
  }
  return `<div class="moment-box center">
    <h2>⏱️ Fim do prolongamento</h2>
    <p>Resultado final após 120 minutos: <b>${m.score.us}-${m.score.them}</b> para ${m.score.us > m.score.them ? 'a tua equipa' : 'o adversário'}${h(aggText(s, m))}.</p>
    <button class="btn primary big" data-action="m-end">Terminar o jogo →</button>
  </div>`;
}

function shootoutHtml(s, m) {
  const so = m.shootout;
  const sc = shootoutScore(so);
  const row = (side) => {
    const ks = so.kicks.filter((k) => k.side === side);
    const total = Math.max(5, ks.length, side === 'us' ? sc.themT : sc.usT);
    let out = '';
    for (let i = 0; i < total; i++) {
      const k = ks[i];
      out += k ? `<span class="pk ${k.scored ? 'in' : 'out'}${k.me ? ' me' : ''}" title="${h(k.name)}">${k.scored ? '⚽' : '✖'}</span>` : '<span class="pk"></span>';
    }
    const id = side === 'us' ? m.clubId : m.oppId;
    return `<div class="pk-row">${badge(id, 26)}<b class="pk-team">${h(clubName(id))}</b><div class="pk-dots">${out}</div><b class="pk-score">${side === 'us' ? sc.us : sc.them}</b></div>`;
  };
  const last = so.kicks[so.kicks.length - 1];
  const lastTxt = last ? `<p class="pk-last ${last.side === 'us' ? (last.scored ? 'green' : 'red') : (last.scored ? 'red' : 'green')}">${last.me ? '<b>Tu</b>' : `<b>${h(last.name)}</b> (${h(clubName(last.side === 'us' ? m.clubId : m.oppId))})`}: ${last.scored ? `GOLO ${last.me ? '' : `— ${h(last.how)}`}` : `falhou — ${h(last.how)}`}</p>` : '<p class="muted">Os capitães já escolheram a baliza. Vai começar o desempate!</p>';
  let body;
  if (so.winner) {
    const won = so.winner === m.clubId;
    body = `<h3 class="${won ? 'green' : 'red'}">${won ? '🎉 A tua equipa vence nos penáltis!' : '💔 A tua equipa perde nos penáltis.'}</h3>
      <button class="btn primary big" data-action="so-finish">Continuar →</button>`;
  } else if (so.pk) {
    const pk = so.pk;
    body = `<p><b>${pk.stage === 'shoot' ? '🎯 É a tua vez! Escolhe onde rematar.' : ''}</b></p>${goalSvg(pk)}
      ${pk.stage === 'shoot' ? '<p class="tiny muted center">O guarda-redes escolhe um lado antes do remate. O círculo mostra a tua margem de erro.</p>' : `<div class="outcome ${pk.shot.result === 'golo' ? 'green' : 'red'}" style="animation: pop .3s .55s both">${{ golo: 'GOLO! Não tremeste!', defesa: 'Defendido! O guarda-redes adivinhou...', fora: 'Ao lado...', porcima: 'Por cima da barra...', poste: 'Ao poste!!', barra: 'Na barra!!' }[pk.shot.result]}</div>
      <button class="btn primary" data-action="so-next" style="animation: pop .3s .6s both">Continuar →</button>`}`;
  } else {
    const side = nextKickSide(so);
    const idx = side === 'us' ? sc.usT : sc.themT;
    const name = so.takers[side][idx % so.takers[side].length];
    body = `<p class="muted">Próximo: <b>${h(name)}</b> (${h(clubName(side === 'us' ? m.clubId : m.oppId))})${idx >= 5 ? ' · morte súbita' : ''}</p>
      <div class="row center-row"><button class="btn primary" data-action="so-next">Ver penálti ▶</button><button class="btn" data-action="so-auto">⏩ ${so.playerName ? 'Até à minha vez' : 'Até ao fim'}</button></div>`;
  }
  return `<div class="moment-box shootout">
    <div class="row between"><h2>🎯 Desempate por penáltis</h2><span class="pill y">${sc.us} - ${sc.them}</span></div>
    ${row('us')}${row('them')}
    ${so.playerName ? '' : '<p class="tiny muted">Não estás em campo: vês o desempate do banco.</p>'}
    ${lastTxt}
    ${body}
  </div>`;
}

function mountPenalty(s, m) {
  const so = m.shootout;
  const svg = document.getElementById('goal-svg');
  if (!svg || !so.pk) return;
  const aim = document.getElementById('aim');
  setAim(shotSigma(s, m, 'penalti'));
  svg.addEventListener('pointermove', (e) => {
    const p = svgPoint(svg, e);
    aim.style.display = '';
    aim.setAttribute('transform', `translate(${p.x},${p.y})`);
  });
  svg.addEventListener('pointerleave', () => { aim.style.display = 'none'; });
  svg.addEventListener('click', (e) => {
    if (!so.pk || so.pk.stage !== 'shoot') return;
    const p = svgPoint(svg, e);
    if (p.y > GROUND + 40) return;
    const target = { x: (p.x - X0) / PPM, y: clamp((GROUND - p.y) / PPM, 0.05, 4) };
    const rad = aimRadius(shotSigma(s, m, 'penalti'));
    const r = resolvePenalty(s, m, target);
    so.pk = { stage: 'result', shot: { target, actual: r.actual, gkPoint: r.gkPoint, result: r.result, r: rad } };
    if (r.result === 'golo') goalFlash(true, 'Penálti convertido!');
    app.save(); app.render();
  });
}

const preparePlayerKick = (so) => { if (!so.winner && isPlayerKick(so)) so.pk = { stage: 'shoot' }; };

function oddsTxt(p) { return `~${Math.round(p * 100)}%`; }

function chooseHtml(s, m, a) {
  const pitch = pitchSvg(s, m, a.type);
  let choices = '';
  switch (a.type) {
    case 'drible':
      choices = `<button class="btn" data-action="m-choice" data-c="driblar">🪄 Tentar o drible<small>Sucesso ${oddsTxt(dribbleOdds(s, m))} · se passares, ficas na cara do golo</small></button>
        <button class="btn" data-action="m-choice" data-c="passar">🧭 Soltar no colega<small>Passe seguro ${oddsTxt(passOdds(s, m, 'seguro'))}</small></button>
        <button class="btn" data-action="m-choice" data-c="longe">🚀 Rematar de longe<small>Muito menos preciso</small></button>`;
      break;
    case 'passe':
      choices = `<button class="btn" data-action="m-choice" data-c="seguro">🟢 Passe simples<small>Sucesso ${oddsTxt(passOdds(s, m, 'seguro'))} · pouco perigo criado</small></button>
        <button class="btn" data-action="m-choice" data-c="arriscado">🔴 Passe de rutura<small>Sucesso ${oddsTxt(passOdds(s, m, 'arriscado'))} · grande ocasião de golo</small></button>`;
      break;
    case 'defesa':
      choices = `<button class="btn" data-action="m-choice" data-c="carrinho">🦵 Carrinho<small>Acerta no verde: ${oddsTxt(tackleOdds(s, m, 'carrinho', 0.6, true))} · fora do verde: falta ou cartão</small></button>
        <button class="btn" data-action="m-choice" data-c="posicao">🛡️ Manter posição e marcar<small>Sucesso ${oddsTxt(tackleOdds(s, m, 'posicao'))} · mais seguro, menos brilho</small></button>`;
      break;
    case 'desmarcacao':
      choices = `<button class="btn" data-action="m-choice" data-c="arriscar">🏃 Arriscar a corrida nas costas<small>Acerta no tempo: cedo = fora de jogo, tarde = não chegas · se acertares, ficas isolado (${oddsTxt(runOdds(s, m, 0.7))}) e a nota sobe muito</small></button>
        <button class="btn" data-action="m-choice" data-c="apoio">🤝 Pedir a bola no pé<small>Mais seguro (${oddsTxt(passOdds(s, m, 'seguro'))}), pode dar remate à entrada da área</small></button>`;
      break;
    case 'cruzamento':
      choices = a.zones.map((z, i) => `<button class="btn" data-action="m-choice" data-c="zona" data-z="${i}">🎯 ${z.name}<small>${z.defenders === 0 ? 'Colega sozinho' : `${z.defenders} defesa${z.defenders > 1 ? 's' : ''} a marcar`} · sucesso ${oddsTxt(crossOdds(s, m, z, 0.75))} com bom timing</small></button>`).join('');
      break;
    case 'corte':
      choices = `<button class="btn" data-action="m-choice" data-c="afastar">💥 Afastar de cabeça<small>Sucesso ${oddsTxt(aerialOdds(s, m, 'afastar'))} · seguro</small></button>
        <button class="btn" data-action="m-choice" data-c="amortecer">🎯 Amortecer e sair a jogar<small>Sucesso ${oddsTxt(aerialOdds(s, m, 'amortecer'))} · arriscado, pode lançar contra-ataque</small></button>`;
      break;
  }
  return `${pitch}${a.stage === 'choose' ? `<div class="choices">${choices}</div>` : ''}`;
}

function pitchSvg(s, m, type) {
  const us = getTeam(m.clubId), them = getTeam(m.oppId);
  const dot = (x, y, c, c2, label = '') => `<g><circle cx="${x}" cy="${y}" r="12" fill="${c}" stroke="${c2}" stroke-width="3"/>${label ? `<text x="${x}" y="${y - 18}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${label}</text>` : ''}</g>`;
  const me = (x, y) => `<g><circle cx="${x}" cy="${y}" r="14" fill="#f5c542" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#111">TU</text></g>`;
  const arrow = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="3" stroke-dasharray="7 5" marker-end="url(#ah)"/>`;
  let content = '';
  if (type === 'passe') {
    content = me(140, 170) + dot(230, 120, us.c1, us.c2, 'colega') + dot(430, 70, us.c1, us.c2, 'avançado') + dot(300, 150, them.c1, them.c2) + dot(360, 95, them.c1, them.c2) + dot(400, 130, them.c1, them.c2)
      + arrow(155, 162, 215, 128, '#3ddc84') + arrow(158, 160, 415, 78, '#ff5d5d');
  } else if (type === 'drible') {
    content = me(160, 140) + dot(260, 140, them.c1, them.c2) + dot(380, 90, them.c1, them.c2) + dot(250, 220, us.c1, us.c2, 'colega') + arrow(175, 140, 330, 120, '#f5c542');
  } else if (type === 'desmarcacao') {
    content = `<line x1="360" y1="20" x2="360" y2="230" stroke="#ff5d5d" stroke-width="2" stroke-dasharray="6 5"/><text x="366" y="34" font-size="11" fill="#ff9b9b">linha do fora de jogo</text>`
      + me(330, 130) + dot(370, 80, them.c1, them.c2) + dot(372, 140, them.c1, them.c2) + dot(368, 195, them.c1, them.c2)
      + dot(180, 190, us.c1, us.c2, 'colega') + arrow(345, 125, 470, 95, '#f5c542') + arrow(195, 182, 455, 102, '#ffffff');
  } else if (type === 'cruzamento') {
    const zs = (s.match.active && s.match.active.zones) || [];
    const zp = [[468, 72], [492, 126], [468, 182]];
    const sel = s.match.active && s.match.active.zone ? s.match.active.zone.idx : -1;
    content = me(300, 232);
    zs.forEach((z, i) => {
      const [x, y] = zp[i];
      content += `<circle cx="${x}" cy="${y}" r="24" fill="${i === sel ? '#f5c54255' : '#f5c54218'}" stroke="#f5c542" stroke-width="${i === sel ? 3 : 1.5}" stroke-dasharray="4 3"/>`
        + `<text x="${x - 30}" y="${y + 4}" text-anchor="end" font-size="11" font-weight="700" fill="#fff">${i + 1}. ${z.name}</text>`
        + dot(x - 8, y, us.c1, us.c2);
      for (let k = 0; k < z.defenders; k++) content += `<circle cx="${x + 10 + k * 9}" cy="${y + (k % 2 ? 9 : -9)}" r="7" fill="${them.c1}" stroke="${them.c2}" stroke-width="2"/>`;
    });
    if (sel >= 0) content += arrow(315, 225, zp[sel][0] - 22, zp[sel][1] + 8, '#f5c542');
  } else if (type === 'defesa') {
    content = me(330, 130) + dot(180, 130, them.c1, them.c2, 'avançado') + dot(120, 200, them.c1, them.c2) + dot(420, 60, us.c1, us.c2) + arrow(195, 130, 300, 130, '#ff5d5d');
  } else {
    content = me(400, 120) + dot(380, 90, them.c1, them.c2) + dot(430, 150, them.c1, them.c2) + dot(350, 160, us.c1, us.c2) + arrow(80, 30, 385, 110, '#ffffff');
  }
  const goalRight = type === 'corte' || type === 'defesa' ? '' : '';
  return `<svg class="pitch-svg" viewBox="0 0 560 250" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#fff"/></marker></defs>
    <rect width="560" height="250" rx="12" fill="#2f7a3f"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${i * 80}" y="0" width="40" height="250" fill="#2a6e39"/>`).join('')}
    <g stroke="#ffffffaa" stroke-width="2" fill="none">
      ${type === 'corte' || type === 'defesa' ? '<rect x="440" y="45" width="120" height="160"/><rect x="510" y="90" width="50" height="70"/>' : '<rect x="440" y="45" width="120" height="160"/><rect x="510" y="90" width="50" height="70"/>'}
      <line x1="0" y1="0" x2="0" y2="250"/>
    </g>
    ${content}${goalRight}
  </svg>`;
}

function timingHtml(s, m, a) {
  if (a.type === 'desmarcacao') {
    return `${pitchSvg(s, m, 'desmarcacao')}
    <p class="center"><b>Arranca no momento certo!</b> Carrega quando o marcador estiver na zona verde. Antes = <span class="red">fora de jogo</span>, depois = <span class="yellow">o defesa chega primeiro</span>.</p>
    <div class="timing" id="timing"><div class="zone" style="left:${a.zone.left}%;width:${a.zone.width}%"></div><div class="perfect" style="left:calc(${a.zone.left + a.zone.width / 2}% - 2px)"></div><div class="marker" id="timing-marker" style="left:0%"></div></div>
    <div class="row between tiny muted" style="margin-top:-6px"><span>◀ cedo (fora de jogo)</span><span>tarde ▶</span></div>
    <p class="center"><button class="btn primary big" data-action="m-tackle-now">ARRANCAR!</button></p>`;
  }
  const cross = a.type === 'cruzamento';
  return `${pitchSvg(s, m, cross ? 'cruzamento' : 'defesa')}
    <p class="center">${cross ? `<b>Cruza para o ${h(a.zone.target)}!</b> Carrega quando o marcador estiver na zona verde.` : '<b>Carrinho!</b> Carrega no botão (ou Espaço) quando o marcador estiver na zona verde — o centro é perfeito.'}</p>
    <div class="timing" id="timing"><div class="zone" style="left:${a.zone.left}%;width:${a.zone.width}%"></div><div class="perfect" style="left:calc(${a.zone.left + a.zone.width / 2}% - 2px)"></div><div class="marker" id="timing-marker" style="left:0%"></div></div>
    <p class="center"><button class="btn primary big" data-action="m-tackle-now">${cross ? 'CRUZAR!' : 'AGORA!'}</button></p>`;
}

// ---------- Montagem pós-render (eventos do SVG, animações) ----------

export function mountMatch() {
  const s = app.state;
  if (!s || !s.match) return;
  const m = s.match;
  if (s.phase === 'match') checkGoals(m);
  if (m.etPending || m.etOver || m.shootout) {
    stopTimer();
    const pk = m.shootout && m.shootout.pk;
    if (pk && pk.stage === 'shoot') mountPenalty(s, m);
    else if (pk && pk.shot) animateShot(pk.shot);
    return;
  }
  if (s.phase === 'match' && !m.active && !timer) startTimer();
  const a = m.active;
  if (!a) return;
  a.fresh = false;
  if (a.stage === 'shoot') mountShot(s, m, a);
  if (a.stage === 'result' && a.shot) animateShot(a.shot);
  if (a.stage === 'timing') mountTiming(s, m, a);
}

function svgPoint(svg, evt) {
  // mapeamento pelo retângulo do SVG (funciona também com o zoom do HUD)
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const k = Math.min(r.width / vb.width, r.height / vb.height);
  const ox = (r.width - vb.width * k) / 2, oy = (r.height - vb.height * k) / 2;
  return { x: vb.x + (evt.clientX - r.left - ox) / k, y: vb.y + (evt.clientY - r.top - oy) / k };
}

function mountShot(s, m, a) {
  const svg = document.getElementById('goal-svg');
  if (!svg) return;
  const aim = document.getElementById('aim');
  setAim(shotSigma(s, m, a.kind));
  svg.addEventListener('pointermove', (e) => {
    const p = svgPoint(svg, e);
    aim.style.display = '';
    aim.setAttribute('transform', `translate(${p.x},${p.y})`);
  });
  svg.addEventListener('pointerleave', () => { aim.style.display = 'none'; });
  svg.addEventListener('click', (e) => {
    if (a.stage !== 'shoot') return;
    const p = svgPoint(svg, e);
    if (p.y > GROUND + 40) return; // clique na relva, ignora
    const target = { x: (p.x - X0) / PPM, y: clamp((GROUND - p.y) / PPM, 0.05, 4) };
    const rad = aimRadius(shotSigma(s, m, a.kind));
    const r = resolveShot(s, m, target, a.kind);
    a.shot = { target, actual: r.actual, gkPoint: r.gkPoint, result: r.result, r: rad };
    const text = {
      golo: a.kind === 'cabeca' ? 'GOLOOO de cabeça! Imparável!' : 'GOLOOOO! Bola no fundo das redes!',
      defesa: 'Grande defesa do guarda-redes!',
      fora: 'Ao lado! Por pouco...',
      porcima: 'Por cima da barra!',
      poste: 'Ao poste!! Tão perto...',
      barra: 'Na barra!! Que azar!',
      bloqueado: 'Bloqueado! O defesa atirou-se ao remate.',
    }[r.result];
    closeMoment(m, text, r.result === 'golo');
    app.save(); app.render();
  });
}

function setAim(sigma) {
  const el = document.getElementById('aim-sigma');
  if (!el) return;
  // o remate cai sempre dentro deste círculo (ver aimOffset em match.js)
  el.setAttribute('r', String(aimRadius(sigma) * PPM));
}

// ---------- Guarda-redes: pose geométrica (em píxeis do SVG) ----------
// Origem do GR = anca; ombros em (±18,-46); luva a 39 px do ombro; braços convergentes chegam a (0,-81) do corpo.
const GK_O = { x: 426, y: 228 };
const SHOULDER = [[-18, -46], [18, -46]];
const ARM = 39;
const REACH_PX = 81;
const rot = (p, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t); return { x: p[0] * c - p[1] * sn, y: p[0] * sn + p[1] * c }; };
function gkPosePx(B) {
  const v = { x: B.x - GK_O.x, y: B.y - GK_O.y };
  const d = Math.hypot(v.x, v.y) || 1;
  const u = { x: v.x / d, y: v.y / d };
  let O, angle;
  if (d <= REACH_PX) {
    // bola perto: quase não sai do sítio, inclina-se e estica os braços
    O = { ...GK_O };
    angle = Math.atan2(u.x, -u.y) * 180 / Math.PI * 0.35;
  } else {
    O = { x: B.x - u.x * REACH_PX, y: B.y - u.y * REACH_PX };
    O.y = Math.min(O.y, GROUND - 14); // não atravessa o relvado
    angle = Math.atan2(B.x - O.x, -(B.y - O.y)) * 180 / Math.PI;
  }
  angle = clamp(angle, -110, 110);
  // cada braço aponta do ombro para a bola
  const arms = SHOULDER.map((sh) => {
    const w = rot(sh, angle);
    const dx = B.x - (O.x + w.x), dy = B.y - (O.y + w.y);
    const loc = rot([dx, dy], -angle);
    return Math.atan2(-loc.x, loc.y) * 180 / Math.PI;
  });
  const side = Math.sign(v.x) || 1;
  const high = v.y < -40 && Math.abs(v.x) < 90;
  const legs = high ? [4, -4] : d <= REACH_PX ? [14, -14] : side > 0 ? [24, -6] : [6, -24];
  return { O, angle, arms, legs };
}
// pontos do corpo do GR (para garantir que não "atravessa" a bola quando não a defende)
function gkPoints(pose) {
  const local = [[0, -71], [0, -30], [0, 8], [-9, 70], [9, 70], ...SHOULDER];
  SHOULDER.forEach((sh, i) => { const g = rot([0, ARM], pose.arms[i]); local.push([sh[0] + g.x, sh[1] + g.y]); });
  return local.map((p) => { const w = rot(p, pose.angle); return { x: pose.O.x + w.x, y: pose.O.y + w.y }; });
}
function clearOfBall(T, B) {
  let pose = gkPosePx(T);
  for (let i = 0; i < 10; i++) {
    const near = Math.min(...gkPoints(pose).map((p) => Math.hypot(p.x - B.x, p.y - B.y)));
    if (near > 30) break;
    // afasta o mergulho da bola
    const dir = Math.sign(T.x - B.x) || (B.x > GK_O.x ? -1 : 1);
    T = { x: clamp(T.x + dir * 34, X0 + 20, X1 - 20), y: T.y };
    pose = gkPosePx(T);
  }
  return pose;
}

function applyGk(pose, instant) {
  const gk = document.getElementById('gk');
  if (!gk) return;
  const set = (id, x, y, rot) => { const el = document.getElementById(`gk-${id}`); if (el) { if (instant) el.style.transition = 'none'; el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`; } };
  document.getElementById('gk-inner')?.classList.remove('idle');
  if (instant) gk.style.transition = 'none';
  gk.style.transform = `translate(${pose.O.x}px, ${pose.O.y}px) rotate(${pose.angle}deg)`;
  set('armL', -18, -46, pose.arms[0]); set('armR', 18, -46, pose.arms[1]);
  set('legL', -9, 8, pose.legs[0]); set('legR', 9, 8, pose.legs[1]);
}

// Animação do remate coerente com o resultado: golo entra; defesa desvia; bloqueio fica antes da baliza;
// poste/barra ressalta para fora; fora/por cima sai da baliza.
function animateShot(shot) {
  const ball = document.getElementById('ball');
  if (!ball || !document.getElementById('gk')) return;
  const instant = !!shot.animated;
  const A = shot.actual;
  const center = GOAL_W / 2;
  const B = { x: sx(A.x), y: sy(A.y) };
  const G = { x: sx(shot.gkPoint.x), y: sy(shot.gkPoint.y) };
  let pose;
  if (shot.result === 'defesa') pose = gkPosePx(B); // as luvas tocam na bola
  else if (shot.result === 'bloqueado') pose = gkPosePx({ x: GK_O.x + (G.x - GK_O.x) * 0.3, y: GK_O.y + (G.y - GK_O.y) * 0.3 });
  else pose = clearOfBall(G, B); // não defendeu: o GR nunca fica em cima da bola
  // trajetória da bola em 1 ou 2 fases
  const phases = [];
  const at = (x, y, sc) => `translate(${sx(x)}px, ${sy(y)}px) scale(${sc})`;
  if (shot.result === 'golo') phases.push(at(A.x, A.y, 0.62));
  else if (shot.result === 'defesa') {
    phases.push(at(A.x, A.y, 0.66));
    const out = A.y > 1.9 ? { x: A.x + (A.x > center ? 0.4 : -0.4), y: GOAL_H + 0.6 } : { x: A.x > center ? GOAL_W + 0.35 : -0.35, y: A.y + 0.3 };
    phases.push(at(out.x, out.y, 0.58));
  } else if (shot.result === 'bloqueado') {
    const mid = { x: center + (A.x - center) * 0.3, y: 0.55 };
    phases.push(`translate(${sx(mid.x)}px, ${sy(mid.y) + 45}px) scale(0.9)`);
    phases.push(`translate(${sx(mid.x) + (A.x > center ? 70 : -70)}px, ${GROUND + 40}px) scale(0.92)`);
  } else if (shot.result === 'poste' || shot.result === 'barra') {
    phases.push(at(A.x, A.y, 0.64));
    const out = shot.result === 'barra' ? { x: A.x, y: GOAL_H + 0.9 } : { x: A.x < center ? -0.4 : GOAL_W + 0.4, y: Math.max(0.3, A.y - 0.3) };
    phases.push(at(out.x, out.y, 0.6));
  } else phases.push(at(A.x, A.y, 0.6));
  if (instant) {
    ball.style.transition = 'none';
    ball.style.transform = phases[phases.length - 1];
    applyGk(pose, true);
    if (shot.result === 'bloqueado') { const bl = document.getElementById('blocker'); if (bl) { bl.style.transition = 'none'; bl.style.transform = `translate(${sx(center + (A.x - center) * 0.3)}px, ${GROUND + 34}px) rotate(${A.x > center ? 18 : -18}deg)`; bl.style.opacity = '1'; } }
    return;
  }
  shot.animated = true;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ball.style.transform = phases[0];
    if (shot.result === 'bloqueado') {
      // o defesa que se atira ao remate aparece à frente da baliza
      const bl = document.getElementById('blocker');
      const mx = sx(center + (A.x - center) * 0.3);
      if (bl) { bl.style.transform = `translate(${mx}px, ${GROUND + 34}px) rotate(${A.x > center ? 18 : -18}deg)`; bl.style.opacity = '1'; }
    }
    // o GR reage um instante depois do remate
    setTimeout(() => applyGk(pose, false), 60);
    if (phases[1]) setTimeout(() => { ball.style.transition = 'transform .45s cubic-bezier(.3,.6,.4,1)'; ball.style.transform = phases[1]; }, 560);
    if (shot.result === 'golo') setTimeout(() => document.getElementById('net')?.classList.add('net-hit'), 520);
  }));
}

function mountTiming(s, m, a) {
  const marker = document.getElementById('timing-marker');
  if (!marker) return;
  if (timing) cancelAnimationFrame(timing.raf);
  const speed = 0.9 + Math.max(0, m.oppRating - 60) / 40; // ciclos por segundo
  const t0 = performance.now();
  timing = { pos: 0, raf: 0 };
  const loop = (t) => {
    const phase = ((t - t0) / 1000) * speed;
    const tri = phase % 2 < 1 ? phase % 1 : 1 - (phase % 1);
    timing.pos = tri * 100;
    marker.style.left = `calc(${timing.pos}% - 3px)`;
    timing.raf = requestAnimationFrame(loop);
  };
  timing.raf = requestAnimationFrame(loop);
}

function tackleNow() {
  const s = app.state;
  const m = s.match;
  const a = m && m.active;
  if (!a || a.stage !== 'timing' || !timing) return;
  cancelAnimationFrame(timing.raf);
  const center = a.zone.left + a.zone.width / 2;
  const dist = Math.abs(timing.pos - center);
  // margem de 1,5% para o marcador (tem 6px de largura): se tocar no verde, conta como dentro
  const inZone = timing.pos >= a.zone.left - 1.5 && timing.pos <= a.zone.left + a.zone.width + 1.5;
  a._pos = timing.pos;
  const q = clamp(1 - dist / (a.zone.width / 2 + 1.5), 0, 1);
  timing = null;
  if (a.type === 'desmarcacao') {
    const t = inZone ? 'certo' : (a.zone && a._pos < a.zone.left ? 'cedo' : 'tarde');
    const r = resolveRun(s, m, t, q);
    if (r.result === 'isolado') {
      a.stage = 'shoot'; a.kind = 'perto';
      a.intro = 'Desmarcação perfeita! Estás isolado frente ao guarda-redes — escolhe onde rematar!';
    } else {
      const text = { foradejogo: 'Arrancaste cedo demais: fora de jogo.', tarde: 'Arrancaste tarde e o defesa chegou primeiro.', cortado: 'Boa corrida, mas o defesa conseguiu cortar no último instante.' }[r.result];
      closeMoment(m, text, false);
    }
    app.save(); app.render();
    return;
  }
  if (a.type === 'cruzamento') {
    const z = a.zones[a.zone.idx];
    const r = resolveCross(s, m, z, q, inZone);
    const text = !r.ok ? (q < 0.3 ? 'Cruzamento mal medido, a bola saiu pela linha de fundo.' : 'O cruzamento foi cortado pela defesa.')
      : r.goal ? `Cruzamento perfeito para o ${z.name}... ${r.scorer} cabeceia para GOLO! Assistência tua!` : `Grande cruzamento para o ${z.name}, mas o cabeceamento saiu por cima.`;
    closeMoment(m, text, r.ok);
    app.save(); app.render();
    return;
  }
  const r = resolveTackle(s, m, 'carrinho', q, inZone);
  let text;
  if (r.ok) text = q > 0.8 ? 'Carrinho perfeito! Bola limpa recuperada.' : 'Carrinho certeiro! Bola recuperada.';
  else if (inZone && !r.foul && !r.conceded) text = 'Bom tempo de entrada, mas o avançado ainda conseguiu fugir...';
  else if (r.foul) {
    text = `Falta${r.card === 'vermelho' ? ` — CARTÃO VERMELHO (${m.stats.redReason})! Estás expulso e a equipa fica com 10.` : r.card === 'amarelo' ? ' — cartão amarelo.' : '.'}`;
    if (r.penalty) text += r.conceded ? ' Penálti... e golo do adversário.' : ' Penálti! Mas o guarda-redes defendeu!';
  } else text = r.conceded ? 'Falhaste o carrinho e o avançado marcou.' : 'Falhaste o carrinho, mas o remate saiu ao lado.';
  closeMoment(m, text, r.ok);
  app.save(); app.render();
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && app.state && app.state.match && app.state.match.active && app.state.match.active.stage === 'timing') {
    e.preventDefault();
    tackleNow();
  }
});

// ---------- Ações ----------

register({
  'm-start': () => { playWhistle(); const s = app.state; s.match._seen = { ...s.match.score }; s.phase = 'match'; s.match.feed.push({ minute: 0, text: '🟢 Começa o jogo!', team: 'info' }); app.save(); app.render(); },
  'm-skip': () => {
    const s = app.state;
    const m = s.match;
    const next = pendingMoments(m)[0];
    stopTimer();
    if (next) { advanceTo(s, m, next.minute); openMoment(m, next); app.save(); app.render(); }
    else endMatch();
  },
  'm-resume': () => {
    const s = app.state;
    s.match.active = null;
    app.save(); app.render();
  },
  'm-choice': (d) => {
    const s = app.state;
    const m = s.match;
    const a = m.active;
    if (!a || a.stage !== 'choose') return;
    const c = d.c;
    if (a.type === 'drible') {
      if (c === 'driblar') {
        const r = resolveDribble(s, m);
        if (r.ok) { a.stage = 'shoot'; a.kind = 'perto'; a.intro = 'Passaste pelo defesa! Estás na cara do guarda-redes — escolhe o sítio!'; }
        else closeMoment(m, 'O defesa leu o lance e tirou-te a bola.', false);
      } else if (c === 'passar') {
        const r = resolvePass(s, m, 'seguro', 0.08);
        closeMoment(m, r.ok ? (r.goal ? 'Soltaste no colega... e ele marca! Assistência tua!' : 'Passe certo, a equipa mantém a posse.') : 'Passe intercetado.', r.ok);
      } else { a.stage = 'shoot'; a.kind = 'longe'; a.intro = 'Arriscas o remate de fora da área... escolhe o sítio!'; }
    } else if (a.type === 'passe') {
      const r = resolvePass(s, m, c);
      let text;
      if (c === 'seguro') text = r.ok ? (r.goal ? 'Passe simples... e o colega faz golo! Assistência tua!' : 'Passe certo, a equipa mantém a posse.') : 'Passe intercetado.';
      else text = r.ok ? (r.goal ? 'Passe de rutura genial! GOLO — assistência tua!' : 'Grande passe, mas o colega não conseguiu finalizar.') : (r.conceded ? 'Perdeste a bola e o adversário marcou no contra-ataque!' : 'Passe intercetado.');
      closeMoment(m, text, r.ok);
    } else if (a.type === 'defesa') {
      if (c === 'carrinho') {
        const p = s.player;
        const width = clamp(10 + (p.attrs.def - 40) * 0.35, 8, 32);
        a.zone = { left: rand(12, 88 - width), width };
        a.stage = 'timing';
      } else {
        const r = resolveTackle(s, m, 'posicao');
        closeMoment(m, r.ok ? 'Fechaste bem o espaço e recuperaste a bola.' : r.conceded ? 'O avançado passou por ti e marcou.' : 'Foste ultrapassado, mas o remate saiu ao lado.', r.ok);
      }
    } else if (a.type === 'desmarcacao') {
      if (c === 'arriscar') {
        const width = clamp(10 + (s.player.attrs.vel - 40) * 0.3, 8, 28);
        a.zone = { left: rand(25, 80 - width), width };
        a.stage = 'timing';
      } else {
        const r = resolvePass(s, m, 'seguro');
        if (r.ok && chance(0.45)) { a.stage = 'shoot'; a.kind = 'remate'; a.intro = 'Recebes no pé à entrada da área e rodas — remata!'; }
        else closeMoment(m, r.ok ? 'Recebeste no pé e a equipa manteve a posse.' : 'O passe para o teu pé foi intercetado.', r.ok);
      }
    } else if (a.type === 'cruzamento') {
      const p = s.player;
      const width = clamp(10 + (p.attrs.pas - 40) * 0.35, 8, 32);
      a.zone = { left: rand(12, 88 - width), width, idx: +d.z, target: a.zones[+d.z].name };
      a.stage = 'timing';
    } else if (a.type === 'corte') {
      const r = resolveAerial(s, m, c);
      let text;
      if (r.ok) text = c === 'afastar' ? 'Afastaste o perigo de cabeça.' : `Dominaste de cabeça e saíste a jogar!${r.counterGoal ? ' ...e a equipa marcou no contra-ataque!' : ''}`;
      else text = r.conceded ? 'Perdeste o lance e a bola acabou na baliza.' : 'Perdeste o duelo, mas o perigo passou.';
      closeMoment(m, text, r.ok);
    }
    app.save(); app.render();
  },
  'm-tackle-now': () => tackleNow(),
  'm-et': () => {
    const s = app.state;
    const m = s.match;
    playExtraTime(s, m);
    m.etPending = false;
    if (tieLevel(s, m)) { startShootout(s, m); preparePlayerKick(m.shootout); } else m.etOver = true;
    app.save(); app.render();
  },
  'm-end': () => { const m = app.state.match; m.etOver = false; endMatch(); },
  'so-next': () => {
    const m = app.state.match;
    const so = m.shootout;
    if (!so || so.winner && !so.pk) return;
    if (so.pk) { so.pk = null; preparePlayerKick(so); app.save(); app.render(); return; }
    const k = aiKick(app.state, m);
    if (k && k.side === 'them' && !k.scored) playWhistle();
    preparePlayerKick(so);
    app.save(); app.render();
  },
  'so-auto': () => {
    const m = app.state.match;
    const so = m.shootout;
    if (!so) return;
    so.pk = null;
    for (let i = 0; i < 40 && !so.winner && !isPlayerKick(so); i++) aiKick(app.state, m);
    preparePlayerKick(so);
    app.save(); app.render();
  },
  'so-finish': () => {
    const s = app.state;
    const m = s.match;
    playWhistle();
    finalizeMatch(s, m);
    s.phase = 'postmatch';
    app.save(); app.render();
  },
  'm-continue': () => {
    const s = app.state;
    const m = s.match;
    afterGame(s, m);
    s.match = null;
    // torneio de seleções no verão: volta ao ecrã de defeso
    if (m.fx.summer) {
      afterSummerGame(s);
      s.phase = 'offseason';
      app.tab = 'semana';
      app.save(); app.render(); window.scrollTo(0, 0);
      return;
    }
    // mais jogos esta semana (taça, Europa, seleção)?
    const next = (s.weekQueue || []).shift();
    if (next) {
      s.match = newMatch(s, next);
      s.phase = 'prematch';
      app.save(); app.render(); window.scrollTo(0, 0);
      toast(`Próximo jogo: ${compInfo(next.compId).name}`);
      return;
    }
    endWeek(s);
    app.tab = 'semana';
    app.save(); app.render();
    window.scrollTo(0, 0);
    checkBlocking();
    if (s.phase === 'offseason') toast('Fim da época!');
  },
});
