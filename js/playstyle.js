// Estilo de jogador: rótulos de personalidade ganhos ao longo da carreira (aparecem na Carreira; requisitos na Ajuda).
// Os contadores ficam em p.traits e sobem com as escolhas do jogador (festas, caridade, expulsões, polémicas...).

export function traits(p) {
  if (!p.traits) p.traits = { parties: 0, charity: 0, reds: 0, clashes: 0, bigGoals: 0, captainWeeks: 0, fixing: 0, prison: 0, interviews: 0 };
  return p.traits;
}

export function addTrait(p, key, v = 1) {
  const t = traits(p);
  t[key] = (t[key] || 0) + v;
}

const count = (p, name) => (p.awards || []).filter((a) => a.name === name).length;
const seasons = (p) => (p.history || []).filter((x) => !x.partial);
const clubsPlayed = (p) => new Set([...(p.history || []).map((x) => x.clubId), p.contract?.clubId].filter(Boolean)).size;
// maior número de épocas seguidas no mesmo clube
function loyalty(p) {
  let best = 0, run = 0, last = null;
  for (const x of p.history || []) {
    if (x.partial) continue;
    run = x.clubId === last ? run + 1 : 1;
    last = x.clubId;
    best = Math.max(best, run);
  }
  return best;
}

// Ordem = prioridade (o primeiro desbloqueado é o estilo principal)
export const PLAY_STYLES = [
  { id: 'goat', icon: '🐐', name: 'GOAT', req: "3 Bolas d'Ouro (ou 1 Mega Bola d'Ouro) e pelo menos 15 troféus.", test: (p) => (count(p, "Bola d'Ouro") >= 3 || count(p, "Mega Bola d'Ouro") >= 1) && (p.trophies || []).length >= 15 },
  { id: 'bandeira', icon: '🚩', name: 'Bandeira do clube', req: '8 épocas seguidas no mesmo clube.', test: (p) => loyalty(p) >= 8 },
  { id: 'lider', icon: '©️', name: 'Líder', req: 'Ser capitão durante pelo menos 30 semanas.', test: (p, t) => t.captainWeeks >= 30 },
  { id: 'semmedo', icon: '🦁', name: 'Sem medo', req: '8 golos em jogos grandes (dérbis, finais, meias-finais).', test: (p, t) => t.bigGoals >= 8 },
  { id: 'matador', icon: '🎯', name: 'Matador', req: 'Uma época com 30 ou mais golos.', test: (p) => [...seasons(p), p.season].some((s) => (s?.goals || 0) >= 30) },
  { id: 'maestro', icon: '🎼', name: 'Maestro', req: 'Uma época com 15 ou mais assistências.', test: (p) => [...seasons(p), p.season].some((s) => (s?.assists || 0) >= 15) },
  { id: 'muralha', icon: '🧱', name: 'Muralha', req: 'Uma época com 15 ou mais jogos sem sofrer golos.', test: (p) => [...seasons(p), p.season].some((s) => (s?.cleanSheets || 0) >= 15) },
  { id: 'modelo', icon: '😇', name: 'Cidadão modelo', req: '3 donativos a instituições, nunca preso nem envolvido em manipulação ou doping, e adeptos 70+.', test: (p, t) => t.charity >= 3 && !t.prison && !t.fixing && !t.doping && p.fans >= 70 },
  { id: 'profissional', icon: '💼', name: 'Profissional', req: '4+ épocas completas, relação com o treinador 75+, no máximo 1 festa e 1 expulsão.', test: (p, t) => seasons(p).length >= 4 && p.coachRelation >= 75 && t.parties <= 1 && t.reds <= 1 },
  { id: 'mediatico', icon: '📸', name: 'Estrela mediática', req: 'Carisma 60+ e 10 entrevistas dadas.', test: (p, t, ctx) => ctx.charisma >= 60 && t.interviews >= 10 },
  { id: 'festa', icon: '🥳', name: 'Homem da festa', req: 'Ir a 4 ou mais festas.', test: (p, t) => t.parties >= 4 },
  { id: 'indisciplinado', icon: '🟥', name: 'Indisciplinado', req: '4 expulsões ou 5 polémicas (choques com o treinador, respostas provocadoras, ataques aos colegas).', test: (p, t) => t.reds >= 4 || t.clashes >= 5 },
  { id: 'mercenario', icon: '💰', name: 'Mercenário', req: 'Jogar em 5 ou mais clubes.', test: (p) => clubsPlayed(p) >= 5 },
  { id: 'malandro', icon: '🕶️', name: 'Malandro', req: 'Aceitar dinheiro para manipular um jogo, usar doping ou ser preso.', test: (p, t) => t.fixing >= 1 || t.prison >= 1 || t.doping >= 1 },
];

// Estilos desbloqueados (por ordem de prioridade); ctx.charisma = carisma atual
export function playStyles(p, ctx = {}) {
  const t = traits(p);
  return PLAY_STYLES.filter((s) => { try { return s.test(p, t, ctx); } catch { return false; } });
}

export function mainStyle(p, ctx = {}) {
  return playStyles(p, ctx)[0] || { id: 'novo', icon: '🌱', name: 'Por definir', req: '' };
}
