// Conteúdo do jogo: posições, atributos, treinos, agentes, marcas, loja, nações.

export const ATTRS = {
  vel: { name: 'Velocidade', short: 'VEL' },
  rem: { name: 'Remate', short: 'REM' },
  pas: { name: 'Passe', short: 'PAS' },
  dri: { name: 'Drible', short: 'DRI' },
  def: { name: 'Defesa', short: 'DEF' },
  cab: { name: 'Cabeceamento', short: 'CAB' },
  fis: { name: 'Físico', short: 'FIS' },
};
export const ATTR_KEYS = Object.keys(ATTRS);

// Pesos do overall por posição + mistura de momentos decisivos
export const POSITIONS = {
  PL: {
    name: 'Ponta de lança', group: 'ATA',
    weights: { rem: 0.3, cab: 0.12, dri: 0.15, vel: 0.15, fis: 0.13, pas: 0.12, def: 0.03 },
    moments: { remate: 40, cabeca: 20, drible: 25, passe: 10, defesa: 5 },
  },
  EXT: {
    name: 'Extremo', group: 'ATA',
    weights: { vel: 0.25, dri: 0.25, rem: 0.17, pas: 0.18, fis: 0.08, cab: 0.03, def: 0.04 },
    moments: { drible: 35, remate: 25, passe: 30, defesa: 10 },
  },
  MO: {
    name: 'Médio ofensivo', group: 'MED',
    weights: { pas: 0.28, dri: 0.22, rem: 0.18, vel: 0.12, fis: 0.08, def: 0.07, cab: 0.05 },
    moments: { passe: 40, remate: 25, drible: 25, defesa: 10 },
  },
  MC: {
    name: 'Médio centro', group: 'MED',
    weights: { pas: 0.26, def: 0.18, fis: 0.15, dri: 0.15, rem: 0.1, vel: 0.1, cab: 0.06 },
    moments: { passe: 40, defesa: 30, remate: 15, drible: 15 },
  },
  LAT: {
    name: 'Lateral', group: 'DEF',
    weights: { vel: 0.24, def: 0.24, fis: 0.15, pas: 0.17, dri: 0.12, cab: 0.05, rem: 0.03 },
    moments: { defesa: 40, passe: 30, drible: 15, corte: 15 },
  },
  DC: {
    name: 'Defesa central', group: 'DEF',
    weights: { def: 0.34, cab: 0.2, fis: 0.2, vel: 0.12, pas: 0.1, dri: 0.02, rem: 0.02 },
    moments: { defesa: 42, corte: 32, cabeca: 12, passe: 14 },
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
  { id: 'nunes', name: 'Ricardo Nunes Management', commission: 0.07, level: 2, reach: 2, wageMult: 1.1, offers: 0.8, sponsorMult: 1.08, minRep: 15,
    desc: 'Agência sólida com contactos em Portugal e Espanha.' },
  { id: 'atlas', name: 'Atlas Sports Group', commission: 0.1, level: 3, reach: 4, wageMult: 1.17, offers: 1.2, sponsorMult: 1.15, minRep: 35,
    desc: 'Agência internacional, boa a negociar salários.' },
  { id: 'meridian', name: 'Meridian Elite', commission: 0.14, level: 4, reach: 6, wageMult: 1.27, offers: 1.7, sponsorMult: 1.25, minRep: 55,
    desc: 'Só trabalha com estrelas. Abre portas dos gigantes europeus.' },
  { id: 'apex', name: 'Apex Superagência', commission: 0.18, level: 5, reach: 8, wageMult: 1.38, offers: 2.2, sponsorMult: 1.35, minRep: 75,
    desc: 'O agente mais poderoso do mundo. Cobra caro, consegue tudo.' },
];

// Marcas fictícias de patrocínio por categoria
export const BRANDS = [
  { id: 'velto', name: 'Velto', cat: 'chuteiras', minRep: 10, prestige: 0.8 },
  { id: 'strix', name: 'Strix Boots', cat: 'chuteiras', minRep: 40, prestige: 1.1 },
  { id: 'aeron', name: 'Aeron Sport', cat: 'chuteiras', minRep: 70, prestige: 1.5 },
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
];
export const BRAND_CATS = {
  chuteiras: 'Chuteiras', bebidas: 'Bebidas', relogios: 'Relógios', automoveis: 'Automóveis',
  roupa: 'Moda', tecnologia: 'Tecnologia', banco: 'Banca', comida: 'Restauração',
};

// Loja: bens materiais. upkeep = custo semanal.
export const SHOP = [
  // Ginásio (bónus de treino)
  { id: 'gym1', cat: 'Ginásio', name: 'Ginásio básico em casa', price: 6000, upkeep: 20, effects: { trainXp: 0.08 }, desc: '+8% XP de treino' },
  { id: 'gym2', cat: 'Ginásio', name: 'Ginásio profissional', price: 45000, upkeep: 120, effects: { trainXp: 0.18 }, requires: 'gym1', desc: '+18% XP de treino' },
  { id: 'gym3', cat: 'Ginásio', name: 'Centro de alto rendimento', price: 350000, upkeep: 700, effects: { trainXp: 0.3, injury: -0.15 }, requires: 'gym2', desc: '+30% XP de treino, -15% risco de lesão' },
  // Carros (estilo)
  { id: 'car1', cat: 'Carro', name: 'Utilitário usado', price: 7000, upkeep: 25, effects: { style: 3 }, desc: '+3 estilo' },
  { id: 'car2', cat: 'Carro', name: 'Desportivo alemão', price: 65000, upkeep: 150, effects: { style: 10 }, desc: '+10 estilo' },
  { id: 'car3', cat: 'Carro', name: 'Topo de gama italiano', price: 280000, upkeep: 600, effects: { style: 20 }, desc: '+20 estilo' },
  { id: 'car4', cat: 'Carro', name: 'Hiperdesportivo', price: 1800000, upkeep: 3000, effects: { style: 32 }, desc: '+32 estilo' },
  // Casa (recuperação + estilo)
  { id: 'house1', cat: 'Casa', name: 'Apartamento T2', price: 150000, upkeep: 200, effects: { recovery: 2, style: 3 }, desc: '+2 energia/dia, +3 estilo' },
  { id: 'house2', cat: 'Casa', name: 'Moradia com piscina', price: 800000, upkeep: 900, effects: { recovery: 4, style: 10 }, desc: '+4 energia/dia, +10 estilo' },
  { id: 'house3', cat: 'Casa', name: 'Mansão à beira-mar', price: 5000000, upkeep: 4000, effects: { recovery: 6, style: 22 }, desc: '+6 energia/dia, +22 estilo' },
  // Staff pessoal (sem compra, só custo semanal)
  { id: 'chef', cat: 'Staff', name: 'Nutricionista e chef', price: 0, upkeep: 900, effects: { recovery: 3, trainXp: 0.04 }, desc: '+3 energia/dia, +4% XP' },
  { id: 'physio', cat: 'Staff', name: 'Fisioterapeuta pessoal', price: 0, upkeep: 1400, effects: { injury: -0.35, injuryHeal: 1 }, desc: '-35% risco de lesão, recupera mais rápido' },
  { id: 'pr', cat: 'Staff', name: 'Gestor de imagem', price: 0, upkeep: 1800, effects: { style: 8, sponsor: 0.15 }, desc: '+8 estilo, +15% propostas de patrocínio' },
  // Estilo
  { id: 'watch', cat: 'Estilo', name: 'Relógio de luxo', price: 25000, upkeep: 0, effects: { style: 5 }, desc: '+5 estilo' },
  { id: 'wardrobe', cat: 'Estilo', name: 'Guarda-roupa de designer', price: 60000, upkeep: 0, effects: { style: 7 }, desc: '+7 estilo' },
  { id: 'yacht', cat: 'Estilo', name: 'Iate', price: 9000000, upkeep: 8000, effects: { style: 25 }, desc: '+25 estilo' },
];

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
