// Conteúdo do jogo: posições, atributos, treinos, agentes, marcas, loja, nações.

export const ATTRS = {
  vel: { name: 'Velocidade', short: 'VEL' },
  rem: { name: 'Remate', short: 'REM' },
  pas: { name: 'Passe', short: 'PAS' },
  dri: { name: 'Drible', short: 'DRI' },
  def: { name: 'Defesa', short: 'DEF' },
  cab: { name: 'Cabeceamento', short: 'CAB' },
  fis: { name: 'Físico', short: 'FIS' },
  res: { name: 'Resistência', short: 'RES' }, // conta pouco no overall; define o cansaço nos treinos e os minutos em jogo
};
export const ATTR_KEYS = Object.keys(ATTRS);

// Pesos do overall por posição + mistura de momentos decisivos
export const POSITIONS = {
  PL: {
    name: 'Ponta de lança', group: 'ATA',
    weights: { rem: 0.38, vel: 0.16, dri: 0.16, cab: 0.12, fis: 0.08, res: 0.05, pas: 0.05 },
    // avançado: ~90% dos momentos são para marcar golo
    moments: { remate: 36, cabeca: 18, drible: 16, desmarcacao: 26, passe: 3 },
  },
  EXT: {
    name: 'Extremo', group: 'ATA',
    weights: { vel: 0.26, dri: 0.26, rem: 0.16, pas: 0.16, res: 0.06, fis: 0.04, cab: 0.02, def: 0.04 },
    moments: { drible: 30, remate: 20, cruzamento: 22, desmarcacao: 16, passe: 8, defesa: 1 },
  },
  MO: {
    name: 'Médio ofensivo', group: 'MED',
    weights: { pas: 0.3, dri: 0.22, rem: 0.18, vel: 0.1, res: 0.06, fis: 0.05, def: 0.05, cab: 0.04 },
    // médio ofensivo: sobretudo passe, muitos remates, pouco a defender
    moments: { passe: 46, remate: 26, drible: 18, desmarcacao: 6, defesa: 4 },
  },
  MC: {
    name: 'Médio centro', group: 'MED',
    weights: { pas: 0.26, def: 0.2, res: 0.12, fis: 0.12, dri: 0.12, rem: 0.08, vel: 0.06, cab: 0.04 },
    // médio centro: maioritariamente passe, alguns remates e alguns carrinhos
    moments: { passe: 56, defesa: 32, remate: 18, drible: 6 },
  },
  LAT: {
    name: 'Lateral', group: 'DEF',
    weights: { vel: 0.22, def: 0.24, res: 0.12, pas: 0.16, dri: 0.1, fis: 0.1, cab: 0.04, rem: 0.02 },
    // lateral: sobretudo a defender; ataca pouco (alguns cruzamentos)
    moments: { defesa: 50, passe: 22, corte: 10, cruzamento: 15, drible: 3 },
  },
  DC: {
    name: 'Defesa central', group: 'DEF',
    weights: { def: 0.36, cab: 0.2, fis: 0.18, vel: 0.1, pas: 0.08, res: 0.06, dri: 0.01, rem: 0.01 },
    // central: quase só carrinhos e passes (e cabeceamentos nos cantos)
    moments: { defesa: 56, passe: 24, corte: 14, cabeca: 6 },
  },
};

// Tipos de treino: distribuição do XP pelos atributos
export const TRAININGS = {
  descanso: { name: 'Descanso', icon: '😴', rest: true, energy: 22, attrs: {} },
  recuperacao: { name: 'Recuperação', icon: '🧊', rest: true, energy: 14, attrs: { fis: 0.3 }, xpMult: 0.25 },
  finalizacao: { name: 'Finalização', icon: '🎯', attrs: { rem: 0.75, cab: 0.25 } },
  passe: { name: 'Passe e visão', icon: '🧭', attrs: { pas: 0.8, dri: 0.2 } },
  drible: { name: 'Drible e técnica', icon: '🪄', attrs: { dri: 0.8, vel: 0.2 } },
  velocidade: { name: 'Velocidade', icon: '⚡', attrs: { vel: 0.8, fis: 0.2 } },
  fisico: { name: 'Físico e força', icon: '🏋️', attrs: { fis: 0.8, vel: 0.2 } },
  defesa: { name: 'Defesa e marcação', icon: '🛡️', attrs: { def: 0.8, fis: 0.2 } },
  aereo: { name: 'Jogo aéreo', icon: '🦒', attrs: { cab: 0.8, fis: 0.2 } },
  resistencia: { name: 'Resistência', icon: '🫁', attrs: { res: 1.05, fis: 0.2 } },
};

export const INTENSITIES = {
  leve: { name: 'Leve', energy: -6, xp: 0.5, injury: 0 },
  normal: { name: 'Normal', energy: -12, xp: 1, injury: 0.4 },
  intensa: { name: 'Intensa', energy: -20, xp: 1.6, injury: 1 },
};

export const WEEK_DAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];

// Agentes: comissão vs. alcance (clubes melhores), negociação e mais propostas.
export const AGENTS = [
  { id: 'none', name: 'Sem agente', commission: 0, level: 0, reach: 0, wageMult: 1.0, offers: 0, sponsorMult: 1.0, minRep: 0,
    desc: 'Ficas com tudo, mas poucos clubes sabem que existes.' },
  { id: 'primo', name: 'Zé Primo (amigo da família)', commission: 0.04, level: 1, reach: 1, wageMult: 1.04, offers: 0.4, sponsorMult: 1.0, minRep: 0,
    desc: 'Barato e leal, contactos só a nível nacional.' },
  { id: 'lusofut', name: 'LusoFut Agenciamento', commission: 0.055, level: 2, reach: 1.5, wageMult: 1.07, offers: 0.6, sponsorMult: 1.04, minRep: 8,
    desc: 'Pequena agência regional, com bons contactos nas divisões secundárias.' },
  { id: 'nunes', name: 'Ricardo Nunes Management', commission: 0.07, level: 3, reach: 2, wageMult: 1.1, offers: 0.8, sponsorMult: 1.08, minRep: 15,
    desc: 'Agência sólida com contactos em Portugal e Espanha.' },
  { id: 'iberica', name: 'Ibérica Talentos', commission: 0.085, level: 4, reach: 3, wageMult: 1.13, offers: 1.0, sponsorMult: 1.11, minRep: 25,
    desc: 'Contactos fortes em Portugal, Espanha e no Brasil.' },
  { id: 'atlas', name: 'Atlas Sports Group', commission: 0.1, level: 5, reach: 4, wageMult: 1.17, offers: 1.2, sponsorMult: 1.15, minRep: 35,
    desc: 'Agência internacional, boa a negociar salários.' },
  { id: 'northstar', name: 'Northstar Football', commission: 0.12, level: 6, reach: 5, wageMult: 1.22, offers: 1.45, sponsorMult: 1.2, minRep: 45,
    desc: 'Especialistas em levar talentos para Inglaterra e Alemanha.' },
  { id: 'meridian', name: 'Meridian Elite', commission: 0.14, level: 7, reach: 6, wageMult: 1.27, offers: 1.7, sponsorMult: 1.25, minRep: 55,
    desc: 'Só trabalha com estrelas. Abre portas dos gigantes europeus.' },
  { id: 'goldline', name: 'Goldline Global', commission: 0.16, level: 8, reach: 7, wageMult: 1.32, offers: 1.95, sponsorMult: 1.3, minRep: 65,
    desc: 'Rede global: Europa, Américas e Médio Oriente.' },
  { id: 'apex', name: 'Apex Superagência', commission: 0.18, level: 9, reach: 8, wageMult: 1.38, offers: 2.2, sponsorMult: 1.35, minRep: 75,
    desc: 'O agente mais poderoso do mundo. Cobra caro, consegue tudo.' },
];

// Marcas fictícias de patrocínio por categoria
export const BRANDS = [
  { id: 'kicko', name: 'Kicko', cat: 'chuteiras', minRep: 0, prestige: 0.6 },
  { id: 'velto', name: 'Velto', cat: 'chuteiras', minRep: 10, prestige: 0.8 },
  { id: 'strix', name: 'Strix Boots', cat: 'chuteiras', minRep: 40, prestige: 1.1 },
  { id: 'aeron', name: 'Aeron Sport', cat: 'chuteiras', minRep: 70, prestige: 1.5 },
  { id: 'titan', name: 'Titan Strike', cat: 'chuteiras', minRep: 85, prestige: 1.9 },
  { id: 'fresca', name: 'Água Fresca', cat: 'bebidas', minRep: 5, prestige: 0.7 },
  { id: 'voltz', name: 'Voltz Energy', cat: 'bebidas', minRep: 35, prestige: 1.1 },
  { id: 'cronos', name: 'Cronos Relógios', cat: 'relogios', minRep: 45, prestige: 1.2, minStyle: 20 },
  { id: 'aurum', name: 'Aurum Genève', cat: 'relogios', minRep: 75, prestige: 1.6, minStyle: 45 },
  { id: 'mov', name: 'Movi Automóveis', cat: 'automoveis', minRep: 30, prestige: 1.0, minStyle: 10 },
  { id: 'lucent', name: 'Lucent Motors', cat: 'automoveis', minRep: 65, prestige: 1.5, minStyle: 40 },
  { id: 'trama', name: 'Trama Moda', cat: 'roupa', minRep: 20, prestige: 0.9, minStyle: 15 },
  { id: 'noir', name: 'Maison Noir', cat: 'roupa', minRep: 60, prestige: 1.5, minStyle: 50 },
  { id: 'pixel', name: 'Pixel Mobile', cat: 'tecnologia', minRep: 25, prestige: 1.0 },
  { id: 'orbita', name: 'Órbita Tech', cat: 'tecnologia', minRep: 55, prestige: 1.3 },
  { id: 'nexo', name: 'Nexo Banco', cat: 'banco', minRep: 50, prestige: 1.2 },
  { id: 'gula', name: 'Gula Burger', cat: 'comida', minRep: 15, prestige: 0.8 },
  // Patrocínios "estranhos": pagam mais, mas têm controvérsia (0-100%).
  // Afetam os adeptos e a forma como os clubes de topo te veem.
  { id: 'pazeterna', name: 'Funerária Paz Eterna', cat: 'funeraria', minRep: 5, prestige: 0.9, controversy: 45 },
  { id: 'lunacoin', name: 'LunaCoin (cripto)', cat: 'cripto', minRep: 20, prestige: 1.4, controversy: 70 },
  { id: 'pefeliz', name: 'Pomada Anti-Calos Pé Feliz', cat: 'saude', minRep: 5, prestige: 0.8, controversy: 25 },
  { id: 'sultao', name: 'Kebab Sultão 24h', cat: 'comida', minRep: 5, prestige: 0.7, controversy: 15 },
  { id: 'cupido', name: 'Cupido — App de Encontros', cat: 'encontros', minRep: 15, prestige: 1.1, controversy: 40 },
  { id: 'xtreme', name: 'X-Treme Energético Radioativo', cat: 'bebidas', minRep: 10, prestige: 1.0, controversy: 55 },
  { id: 'talvez', name: 'Seguros Talvez', cat: 'seguros', minRep: 10, prestige: 0.9, controversy: 35 },
  { id: 'ultracueca', name: 'Cuecas Ultra-Conforto', cat: 'roupa', minRep: 5, prestige: 0.8, controversy: 30 },
  { id: 'perucapro', name: 'Peruca Pro Premium', cat: 'beleza', minRep: 10, prestige: 0.9, controversy: 50 },
];
export const BRAND_CATS = {
  chuteiras: 'Chuteiras', bebidas: 'Bebidas', relogios: 'Relógios', automoveis: 'Automóveis',
  roupa: 'Moda', tecnologia: 'Tecnologia', banco: 'Banca', comida: 'Restauração',
  funeraria: 'Funerária', cripto: 'Criptomoedas', saude: 'Saúde', encontros: 'Encontros', seguros: 'Seguros', beleza: 'Beleza',
};

// A loja (bens materiais) está em js/data/shop.js

export const NATIONS = [
  { id: 'PT', name: 'Portugal', flag: '🇵🇹', callup: 79 },
  { id: 'BR', name: 'Brasil', flag: '🇧🇷', callup: 81 },
  { id: 'ES', name: 'Espanha', flag: '🇪🇸', callup: 81 },
  { id: 'FR', name: 'França', flag: '🇫🇷', callup: 82 },
  { id: 'EN', name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', callup: 81 },
  { id: 'AR', name: 'Argentina', flag: '🇦🇷', callup: 81 },
  { id: 'DE', name: 'Alemanha', flag: '🇩🇪', callup: 80 },
  { id: 'IT', name: 'Itália', flag: '🇮🇹', callup: 79 },
  { id: 'NL', name: 'Países Baixos', flag: '🇳🇱', callup: 79 },
  { id: 'AO', name: 'Angola', flag: '🇦🇴', callup: 66 },
  { id: 'CV', name: 'Cabo Verde', flag: '🇨🇻', callup: 65 },
  { id: 'MZ', name: 'Moçambique', flag: '🇲🇿', callup: 62 },
  { id: 'GW', name: 'Guiné-Bissau', flag: '🇬🇼', callup: 62 },
];

export const TEAMMATE_NAMES = [
  'Silva', 'Costa', 'Ferreira', 'Pereira', 'Rodrigues', 'Martins', 'Sousa', 'Fernandes', 'Gomes', 'Lopes',
  'Marques', 'Almeida', 'Ribeiro', 'Pinto', 'Carvalho', 'Teixeira', 'Moreira', 'Correia', 'Mendes', 'Nunes',
  'Vieira', 'Monteiro', 'Cardoso', 'Rocha', 'Neves', 'Coelho', 'Cruz', 'Cunha', 'Pires', 'Ramos',
  'Moura', 'Batista', 'Barbosa', 'Tavares', 'Fonseca', 'Lima', 'Morais', 'Castro', 'Matos', 'Santos',
];

export const ROLES = {
  estrela: { name: 'Estrela da equipa', short: 'Estrela', start: 0.97, bench: 1, wage: 1.8, order: 5 },
  titular: { name: 'Titular', short: 'Titular', start: 0.85, bench: 0.9, wage: 1.3, order: 4 },
  rotacao: { name: 'Rotação', short: 'Rotação', start: 0.5, bench: 0.65, wage: 1.0, order: 3 },
  suplente: { name: 'Suplente', short: 'Suplente', start: 0.18, bench: 0.5, wage: 0.75, order: 2 },
  promessa: { name: 'Jovem promessa', short: 'Promessa', start: 0.07, bench: 0.35, wage: 0.55, order: 1 },
};
export const ROLE_ORDER = ['promessa', 'suplente', 'rotacao', 'titular', 'estrela'];
