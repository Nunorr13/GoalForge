// Conquistas (marcar um poker, 1000 golos, Bola d'Ouro...). Desbloqueiam-se ao longo da carreira e aparecem
// num pop-up; a lista completa está no separador Jogador.
const celebrate = (state, c) => (state.celebrations = state.celebrations || []).push(c);

const sum = (list, k) => (list || []).reduce((s, x) => s + (x[k] || 0), 0);
export const careerGoals = (p) => sum(p.history, 'goals') + (p.season?.goals || 0) + (p.intGoals || 0);
const careerAssists = (p) => sum(p.history, 'assists') + (p.season?.assists || 0);
const careerApps = (p) => sum(p.history, 'apps') + (p.season?.apps || 0) + (p.caps || 0);
const trophiesOf = (p, kind, test = () => true) => (p.trophies || []).filter((t) => t.kind === kind && test(t)).length;
const awardsNamed = (p, name) => (p.awards || []).filter((a) => a.name === name).length;
const seasonGoals = (p) => Math.max(p.season?.goals || 0, ...(p.history || []).map((x) => x.goals || 0));
const clubApps = (p) => {
  const by = {};
  for (const x of p.history || []) if (x.clubId) by[x.clubId] = (by[x.clubId] || 0) + (x.apps || 0);
  if (p.contract?.clubId) by[p.contract.clubId] = (by[p.contract.clubId] || 0) + (p.season?.apps || 0);
  return Math.max(0, ...Object.values(by));
};

// m = último jogo (opcional)
export const ACHIEVEMENTS = [
  { id: 'estreia', icon: '👕', name: 'Estreia', desc: 'Joga o primeiro jogo como profissional.', test: (p) => careerApps(p) >= 1 },
  { id: 'golo1', icon: '⚽', name: 'O primeiro de muitos', desc: 'Marca o primeiro golo da carreira.', test: (p) => careerGoals(p) >= 1 },
  { id: 'bis', icon: '✌️', name: 'Bis', desc: 'Marca 2 golos num jogo.', test: (p, m) => (m?.stats?.goals || 0) >= 2 },
  { id: 'hattrick', icon: '🎩', name: 'Hat-trick', desc: 'Marca 3 golos num jogo.', reward: { attrs: { rem: 1 } }, test: (p, m) => (m?.stats?.goals || 0) >= 3 },
  { id: 'poker', icon: '🃏', name: 'Poker', desc: 'Marca 4 golos num jogo.', reward: { attrs: { rem: 1, cab: 1 } }, test: (p, m) => (m?.stats?.goals || 0) >= 4 },
  { id: 'manita', icon: '🖐️', name: 'Manita', desc: 'Marca 5 golos num jogo.', reward: { attrs: { rem: 2 } }, test: (p, m) => (m?.stats?.goals || 0) >= 5 },
  { id: 'nota10', icon: '💯', name: 'Exibição perfeita', desc: 'Tem nota 10 num jogo.', reward: { attrs: { fis: 1, res: 1 } }, test: (p, m) => m?.rating >= 10 },
  { id: 'assist3', icon: '🎁', name: 'Pai Natal', desc: 'Faz 3 assistências num jogo.', reward: { attrs: { pas: 2 } }, test: (p, m) => (m?.stats?.assists || 0) >= 3 },
  { id: 'penalti', icon: '🎯', name: 'Sangue frio', desc: 'Marca no desempate por penáltis e a tua equipa vence.', reward: { perk: 'frieza' }, test: (p, m) => !!m?.shootout?.kicks?.some((k) => k.me && k.scored) && m.shootout.winner === m.clubId },
  { id: 'g50', icon: '5️⃣', name: '50 golos', desc: 'Chega aos 50 golos na carreira (clubes e seleção).', test: (p) => careerGoals(p) >= 50 },
  { id: 'g100', icon: '💯', name: 'Centenário', desc: 'Chega aos 100 golos na carreira.', reward: { attrs: { rem: 1 } }, test: (p) => careerGoals(p) >= 100 },
  { id: 'g250', icon: '🔥', name: '250 golos', desc: 'Chega aos 250 golos na carreira.', test: (p) => careerGoals(p) >= 250 },
  { id: 'g500', icon: '🌋', name: '500 golos', desc: 'Chega aos 500 golos na carreira.', reward: { attrs: { rem: 2 } }, test: (p) => careerGoals(p) >= 500 },
  { id: 'g800', icon: '🚀', name: '800 golos', desc: 'Chega aos 800 golos na carreira.', test: (p) => careerGoals(p) >= 800 },
  { id: 'g1000', icon: '👑', name: 'Mil golos', desc: 'Marca 1000 golos na carreira.', reward: { attrs: { rem: 2, cab: 1 } }, test: (p) => careerGoals(p) >= 1000 },
  { id: 'a100', icon: '🧭', name: '100 assistências', desc: 'Chega às 100 assistências na carreira.', reward: { attrs: { pas: 1 } }, test: (p) => careerAssists(p) >= 100 },
  { id: 'a250', icon: '🪄', name: 'Maestro', desc: 'Chega às 250 assistências na carreira.', reward: { attrs: { pas: 2, dri: 1 } }, test: (p) => careerAssists(p) >= 250 },
  { id: 'j100', icon: '📅', name: '100 jogos', desc: 'Faz 100 jogos na carreira.', reward: { attrs: { res: 1 } }, test: (p) => careerApps(p) >= 100 },
  { id: 'j500', icon: '🏟️', name: '500 jogos', desc: 'Faz 500 jogos na carreira.', reward: { attrs: { res: 2 } }, test: (p) => careerApps(p) >= 500 },
  { id: 'j800', icon: '🗿', name: 'Eterno', desc: 'Faz 800 jogos na carreira.', test: (p) => careerApps(p) >= 800 },
  { id: 'bandeira', icon: '🚩', name: 'Bandeira do clube', desc: 'Faz 300 jogos pelo mesmo clube.', reward: { fans: 15, perk: 'idolo' }, test: (p) => clubApps(p) >= 300 },
  { id: 'epoca40', icon: '🧨', name: 'Máquina de golos', desc: 'Marca 40 golos numa época.', reward: { attrs: { rem: 1 } }, test: (p) => seasonGoals(p) >= 40 },
  { id: 'epoca60', icon: '☄️', name: 'Época histórica', desc: 'Marca 60 golos numa época.', reward: { attrs: { rem: 2 } }, test: (p) => seasonGoals(p) >= 60 },
  { id: 'recorde', icon: '📜', name: 'Recordista', desc: 'Bate um recorde de uma liga numa época.', reward: { rep: 3 }, test: (p) => (p.milestones || []).some((x) => /recorde/i.test(x.text)) || !!p.recordsBroken },
  { id: 'liga', icon: '🥇', name: 'Campeão nacional', desc: 'Ganha uma liga.', test: (p) => trophiesOf(p, 'league') >= 1 },
  { id: 'taca', icon: '🏆', name: 'Dia de festa', desc: 'Ganha uma taça nacional.', test: (p) => trophiesOf(p, 'cup') >= 1 },
  { id: 'continental', icon: '⭐', name: 'Rei do continente', desc: 'Ganha uma competição continental.', reward: { rep: 2 }, test: (p) => trophiesOf(p, 'continental') >= 1 },
  { id: 'elite', icon: '🌟', name: 'Noite de sonho', desc: 'Ganha a Liga Elite Europeia ou a Libertadores.', reward: { rep: 3 }, test: (p) => (p.trophies || []).some((t) => t.compId === 'eu1' || t.compId === 'sa1') },
  { id: 'mundialclubes', icon: '🌐', name: 'Campeão do mundo de clubes', desc: 'Ganha o Mundial de Clubes.', reward: { rep: 3 }, test: (p) => (p.trophies || []).some((t) => t.compId === 'club_wc') },
  { id: 'internacional', icon: '🏳️', name: 'Internacional', desc: 'Estreia-te pela seleção.', test: (p) => (p.caps || 0) >= 1 },
  { id: 'caps100', icon: '🎖️', name: '100 internacionalizações', desc: 'Faz 100 jogos pela seleção.', reward: { attrs: { res: 1 } }, test: (p) => (p.caps || 0) >= 100 },
  { id: 'europeu', icon: '🇪🇺', name: 'Campeão europeu', desc: 'Ganha o Europeu pela seleção.', reward: { rep: 3 }, test: (p) => (p.trophies || []).some((t) => t.compId === 'nat_euro') },
  { id: 'mundial', icon: '🌍', name: 'Campeão do mundo', desc: 'Ganha o Mundial pela seleção.', reward: { rep: 5 }, test: (p) => (p.trophies || []).some((t) => t.compId === 'nat_wc') },
  { id: 'bola', icon: '⚽', name: "Bola d'Ouro", desc: "Ganha a Bola d'Ouro.", reward: { rep: 5, perk: 'estrela' }, test: (p) => awardsNamed(p, "Bola d'Ouro") >= 1 },
  { id: 'bola3', icon: '🏅', name: 'Tricampeão do mundo', desc: "Ganha 3 Bolas d'Ouro.", test: (p) => awardsNamed(p, "Bola d'Ouro") >= 3 },
  { id: 'bola5', icon: '🐐', name: 'GOAT', desc: "Ganha 5 Bolas d'Ouro.", test: (p) => awardsNamed(p, "Bola d'Ouro") >= 5 },
  { id: 'chuteira', icon: '👟', name: "Chuteira d'Ouro", desc: "Ganha a Chuteira d'Ouro.", reward: { attrs: { rem: 1 } }, test: (p) => awardsNamed(p, "Chuteira d'Ouro") >= 1 },
  { id: 'ovr80', icon: '📈', name: 'Craque', desc: 'Chega a 80 de overall.', test: (p, m, o) => o >= 80 },
  { id: 'ovr90', icon: '💎', name: 'Classe mundial', desc: 'Chega a 90 de overall.', test: (p, m, o) => o >= 90 },
  { id: 'ovr95', icon: '👽', name: 'Extraterrestre', desc: 'Chega a 95 de overall.', test: (p, m, o) => o >= 95 },
  { id: 'capitao', icon: '©️', name: 'Capitão', desc: 'Recebe a braçadeira de capitão.', reward: { coach: 5, perk: 'lider' }, test: (p) => !!p.captain || (p.traits?.captainWeeks || 0) > 0 },
  { id: 'milionario', icon: '💰', name: 'Milionário', desc: 'Junta 1 milhão de euros.', test: (p) => (p.money || 0) >= 1e6 },
  { id: 'magnata', icon: '🏦', name: 'Magnata', desc: 'Junta 50 milhões de euros.', test: (p) => (p.money || 0) >= 5e7 },
  { id: 'vermelho', icon: '🟥', name: 'Sangue quente', desc: 'Leva o primeiro cartão vermelho.', test: (p) => (p.traits?.reds || 0) >= 1 },
];

// Recompensas: atributos (permanentes), reputação, adeptos, relação com o treinador ou um perk.
// Nem todas as conquistas dão recompensa.
export const PERKS = {
  frieza: 'Sangue frio: os teus penáltis são mais precisos',
  idolo: 'Ídolo do clube: os adeptos perdoam mais os maus jogos',
  estrela: 'Estrela mundial: patrocínios pagam mais 10%',
  lider: 'Líder: a relação com o treinador sobe mais depressa',
};
const ATTR_NAMES = { vel: 'Velocidade', rem: 'Remate', pas: 'Passe', dri: 'Drible', def: 'Defesa', cab: 'Cabeceamento', fis: 'Físico', res: 'Resistência' };
export function rewardText(r) {
  if (!r) return '';
  const parts = [];
  for (const [k, v] of Object.entries(r.attrs || {})) parts.push(`+${v} ${ATTR_NAMES[k]}`);
  if (r.rep) parts.push(`+${r.rep} reputação`);
  if (r.fans) parts.push(`+${r.fans} adeptos`);
  if (r.coach) parts.push(`+${r.coach} relação com o treinador`);
  if (r.perk) parts.push(PERKS[r.perk].split(':')[0]);
  return parts.join(' · ');
}
// Aplica as recompensas das conquistas desbloqueadas que ainda não foram dadas (também em gravações antigas)
function grantRewards(p) {
  p.achRewards = p.achRewards || {};
  p.perks = p.perks || {};
  for (const a of ACHIEVEMENTS) {
    if (!p.achievements?.[a.id] || p.achRewards[a.id] || !a.reward) continue;
    const r = a.reward;
    for (const [k, v] of Object.entries(r.attrs || {})) p.attrs[k] = Math.min(99, (p.attrs[k] || 0) + v);
    if (r.rep) p.reputation = Math.min(100, (p.reputation || 0) + r.rep);
    if (r.fans) p.fans = Math.min(100, (p.fans || 0) + r.fans);
    if (r.coach) p.coachRelation = Math.min(100, (p.coachRelation || 0) + r.coach);
    if (r.perk) p.perks[r.perk] = true;
    p.achRewards[a.id] = true;
  }
}

// Verifica e desbloqueia. silent: marca sem pop-up (gravações antigas: o que já tinhas feito fica desbloqueado sem avisos)
export function checkAchievements(state, match = null, ovrValue = 0, silent = false) {
  const p = state.player;
  if (!p) return [];
  if (!p.achievements) p.achievements = {};
  const out = [];
  for (const a of ACHIEVEMENTS) {
    if (p.achievements[a.id]) continue;
    let ok = false;
    try { ok = a.test(p, match, ovrValue); } catch { ok = false; }
    if (!ok) continue;
    p.achievements[a.id] = { year: state.world.year, week: state.world.week };
    out.push(a);
    if (!silent) celebrate(state, { icon: a.icon, kicker: '🏅 Conquista desbloqueada', title: a.name, sub: `${a.desc}${a.reward ? ` 🎁 Recompensa: ${rewardText(a.reward)}` : ''}`, small: true });
  }
  grantRewards(p);
  return out;
}
