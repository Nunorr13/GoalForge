// Catálogo de bens. A loja mostra uma seleção que muda todos os meses (4 jornadas) e no início de cada época.
// slot: só o melhor item dessa categoria conta para os efeitos principais (carro, casa).
// line: itens da mesma linha substituem-se (ginásio básico -> profissional -> centro).
// breakChance: probabilidade semanal de avaria (só itens comprados; nos alugados a empresa trata).
// art: sprite de pixel art + cores.
// space (casas): quantos equipamentos de treino (gym) e carros (car) cabem.

export const SHOP_CATS = {
  gym: { name: 'Ginásio e recuperação', icon: '🏋️' },
  car: { name: 'Carros', icon: '🚗', slot: true },
  house: { name: 'Casa', icon: '🏠', slot: true },
  staff: { name: 'Staff pessoal', icon: '🧑‍⚕️', hireOnly: true },
  style: { name: 'Luxo e carisma', icon: '⌚' },
  tech: { name: 'Tecnologia e lazer', icon: '🎮' },
};

export const CATALOG = [
  // Ginásio e recuperação
  { id: 'gym1', cat: 'gym', line: 'gym', tier: 1, name: 'Ginásio básico em casa', price: 6000, upkeep: 20, effects: { trainXp: 0.08 }, art: { sprite: 'dumbbell', a: '#9aa0a6' } },
  { id: 'gym2', cat: 'gym', line: 'gym', tier: 2, name: 'Ginásio profissional', price: 45000, upkeep: 120, effects: { trainXp: 0.18 }, requires: 'gym1', art: { sprite: 'dumbbell', a: '#3ddc84' } },
  { id: 'gym3', cat: 'gym', line: 'gym', tier: 3, name: 'Centro de alto rendimento', price: 350000, upkeep: 700, effects: { trainXp: 0.3, injury: -0.15 }, requires: 'gym2', art: { sprite: 'dumbbell', a: '#f5c542' } },
  { id: 'gymBike', cat: 'gym', name: 'Bicicleta e passadeira', price: 9000, upkeep: 15, effects: { trainXp: 0.04, recovery: 1 }, art: { sprite: 'bike', a: '#5aa9ff' } },
  { id: 'gymPool', cat: 'gym', name: 'Piscina de recuperação', price: 120000, upkeep: 300, effects: { recovery: 3, injury: -0.05 }, art: { sprite: 'pool' } },
  { id: 'gymCryo', cat: 'gym', name: 'Câmara de crioterapia', price: 220000, upkeep: 450, effects: { recovery: 2, injury: -0.15, injuryHeal: 1 }, art: { sprite: 'pool', a: '#bde8ff' } },
  { id: 'gymIce', cat: 'gym', name: 'Banheira de gelo', price: 7000, upkeep: 10, effects: { recovery: 1, injury: -0.05 }, art: { sprite: 'pool', a: '#e6f7ff' } },
  { id: 'gymVideo', cat: 'gym', name: 'Sala de análise de vídeo', price: 25000, upkeep: 60, effects: { trainXp: 0.06 }, art: { sprite: 'screen', a: '#5aa9ff' } },
  { id: 'gymMassage', cat: 'gym', name: 'Cadeira de massagem', price: 4000, upkeep: 0, effects: { recovery: 1 }, art: { sprite: 'chair', a: '#8b5a2b' } },

  // Carros
  { id: 'car1', cat: 'car', name: 'Utilitário usado', price: 7000, upkeep: 25, effects: { style: 3 }, breakChance: 0.05, art: { sprite: 'car', a: '#9aa0a6' } },
  { id: 'carCity', cat: 'car', name: 'Citadino elétrico', price: 22000, upkeep: 30, effects: { style: 5 }, breakChance: 0.012, art: { sprite: 'car', a: '#3ddc84' } },
  { id: 'carSuv', cat: 'car', name: 'SUV familiar', price: 48000, upkeep: 90, effects: { style: 7 }, breakChance: 0.02, art: { sprite: 'suv', a: '#2b4a7a' } },
  { id: 'carPickup', cat: 'car', name: 'Pick-up todo-o-terreno', price: 38000, upkeep: 70, effects: { style: 6 }, breakChance: 0.025, art: { sprite: 'pickup', a: '#4a6b3a' } },
  { id: 'carConvert', cat: 'car', name: 'Descapotável dos anos 60', price: 130000, upkeep: 220, effects: { style: 15 }, breakChance: 0.08, art: { sprite: 'sports', a: '#5aa9ff' } },
  { id: 'car2', cat: 'car', name: 'Desportivo alemão', price: 65000, upkeep: 150, effects: { style: 10 }, breakChance: 0.03, art: { sprite: 'sports', a: '#d8d8d8' } },
  { id: 'carClassic', cat: 'car', name: 'Clássico restaurado', price: 95000, upkeep: 180, effects: { style: 14 }, breakChance: 0.09, art: { sprite: 'car', a: '#c8102e' } },
  { id: 'carLuxEv', cat: 'car', name: 'Elétrico de luxo', price: 160000, upkeep: 200, effects: { style: 16 }, breakChance: 0.01, art: { sprite: 'sports', a: '#111111' } },
  { id: 'car3', cat: 'car', name: 'Topo de gama italiano', price: 280000, upkeep: 600, effects: { style: 20 }, breakChance: 0.05, art: { sprite: 'sports', a: '#e30613' } },
  { id: 'car4', cat: 'car', name: 'Hiperdesportivo', price: 1800000, upkeep: 3000, effects: { style: 32 }, breakChance: 0.06, art: { sprite: 'sports', a: '#f5c542' } },

  // Casa
  { id: 'house1', cat: 'house', name: 'Apartamento T1', price: 90000, upkeep: 150, space: { gym: 1, car: 1 }, effects: { recovery: 2, style: 3 }, art: { sprite: 'flat', a: '#c9b28a' } },
  { id: 'houseLoft', cat: 'house', name: 'Loft no centro', price: 320000, upkeep: 350, space: { gym: 2, car: 2 }, effects: { recovery: 2, style: 7 }, art: { sprite: 'flat', a: '#6c7a89' } },
  { id: 'houseBeach', cat: 'house', name: 'Casa de praia', price: 650000, upkeep: 700, space: { gym: 2, car: 2 }, effects: { recovery: 5, style: 9 }, art: { sprite: 'house', a: '#5aa9ff', b: '#ffffff' } },
  { id: 'house2', cat: 'house', name: 'Moradia com piscina', price: 800000, upkeep: 900, space: { gym: 3, car: 3 }, effects: { recovery: 4, style: 10 }, art: { sprite: 'house', a: '#c8102e', b: '#f4eadb' } },
  { id: 'houseFarm', cat: 'house', name: 'Quinta no campo', price: 1200000, upkeep: 1100, space: { gym: 4, car: 4 }, effects: { recovery: 6, style: 8 }, art: { sprite: 'house', a: '#8b5a2b', b: '#e8d9b5' } },
  { id: 'houseChalet', cat: 'house', name: 'Chalé na montanha', price: 1500000, upkeep: 1300, space: { gym: 3, car: 3 }, effects: { recovery: 6, style: 12 }, art: { sprite: 'chalet', a: '#f4f4f4', b: '#8fd3ff' } },
  { id: 'housePent', cat: 'house', name: 'Penthouse com vista', price: 2500000, upkeep: 2200, space: { gym: 3, car: 3 }, effects: { recovery: 4, style: 18 }, art: { sprite: 'flat', a: '#1b3a8a' } },
  { id: 'houseNY', cat: 'house', name: 'Apartamento em Nova Iorque', price: 3800000, upkeep: 3200, space: { gym: 2, car: 1 }, effects: { recovery: 3, style: 24 }, art: { sprite: 'flat', a: '#3a3a3a' } },
  { id: 'house3', cat: 'house', name: 'Mansão à beira-mar', price: 5000000, upkeep: 4000, space: { gym: 5, car: 5 }, effects: { recovery: 6, style: 22 }, art: { sprite: 'mansion', a: '#2b4a7a', b: '#ffffff' } },

  // Staff (só contratação, pago à semana)
  { id: 'chef', cat: 'staff', name: 'Nutricionista e chef', price: 0, upkeep: 900, effects: { recovery: 3, trainXp: 0.04 }, art: { sprite: 'person', a: '#ffffff' } },
  { id: 'physio', cat: 'staff', name: 'Fisioterapeuta pessoal', price: 0, upkeep: 1400, effects: { injury: -0.35, injuryHeal: 1 }, art: { sprite: 'person', a: '#3ddc84' } },
  { id: 'pr', cat: 'staff', name: 'Gestor de imagem', price: 0, upkeep: 1800, effects: { style: 8, sponsor: 0.15 }, art: { sprite: 'person', a: '#111111' } },
  { id: 'coachP', cat: 'staff', name: 'Treinador pessoal', price: 0, upkeep: 1600, effects: { trainXp: 0.1 }, art: { sprite: 'person', a: '#e30613' } },
  { id: 'driver', cat: 'staff', name: 'Motorista', price: 0, upkeep: 700, effects: { style: 3, recovery: 1 }, art: { sprite: 'person', a: '#2b4a7a' } },
  { id: 'psych', cat: 'staff', name: 'Psicólogo desportivo', price: 0, upkeep: 1200, effects: { trainXp: 0.04, recovery: 1 }, art: { sprite: 'person', a: '#5b2c83' } },
  { id: 'bodyguard', cat: 'staff', name: 'Segurança pessoal', price: 0, upkeep: 1000, effects: { style: 4, sponsor: 0.04 }, art: { sprite: 'person', a: '#15171a' } },
  { id: 'dealer', cat: 'staff', name: 'Vendedor de substâncias', price: 0, upkeep: 1500, effects: {}, shady: true, desc: 'Vende doses de doping: +3 de overall nos jogos e +50% de evolução durante 4 semanas. Controlos antidopagem podem dar suspensões de meses a anos — e só tê-lo contratado já é arriscado.', art: { sprite: 'person', a: '#2a2a2a' } },
  { id: 'analyst', cat: 'staff', name: 'Analista de vídeo', price: 0, upkeep: 1100, effects: { trainXp: 0.05, sponsor: 0.03 }, art: { sprite: 'person', a: '#f5c542' } },

  // Estilo e luxo
  { id: 'sneakers', cat: 'style', name: 'Ténis de edição limitada', price: 3000, upkeep: 0, effects: { style: 2 }, art: { sprite: 'sneaker', a: '#e30613' } },
  { id: 'shades', cat: 'style', name: 'Óculos de designer', price: 4500, upkeep: 0, effects: { style: 2 }, art: { sprite: 'shades', a: '#111111' } },
  { id: 'chain', cat: 'style', name: 'Corrente de ouro', price: 12000, upkeep: 0, effects: { style: 3 }, art: { sprite: 'chain' } },
  { id: 'watch', cat: 'style', name: 'Relógio de luxo', price: 25000, upkeep: 0, effects: { style: 5 }, art: { sprite: 'watch', a: '#9aa0a6' } },
  { id: 'wardrobe', cat: 'style', name: 'Guarda-roupa de designer', price: 60000, upkeep: 0, effects: { style: 7 }, art: { sprite: 'shirt', a: '#5b2c83' } },
  { id: 'watchRare', cat: 'style', name: 'Relógio suíço raro', price: 150000, upkeep: 0, effects: { style: 12 }, art: { sprite: 'watch', a: '#f5c542' } },
  { id: 'artCol', cat: 'style', name: 'Coleção de arte', price: 400000, upkeep: 500, effects: { style: 15 }, art: { sprite: 'painting', a: '#e30613', b: '#2f7fd0' } },
  { id: 'horse', cat: 'style', name: 'Cavalo de corrida', price: 750000, upkeep: 2500, effects: { style: 18, sponsor: 0.03 }, art: { sprite: 'horse', a: '#8b5a2b' } },
  { id: 'yacht', cat: 'style', name: 'Iate', price: 9000000, upkeep: 8000, effects: { style: 25 }, breakChance: 0.03, art: { sprite: 'yacht', a: '#ffffff' } },
  { id: 'jet', cat: 'style', name: 'Jato privado', price: 25000000, upkeep: 15000, effects: { style: 35, recovery: 2 }, breakChance: 0.02, art: { sprite: 'jet', a: '#ffffff' } },

  // Tecnologia e lazer
  { id: 'console', cat: 'tech', name: 'Consola de jogos', price: 600, upkeep: 0, effects: { recovery: 0.5 }, art: { sprite: 'gamepad', a: '#2b2b2b' } },
  { id: 'headphones', cat: 'tech', name: 'Auscultadores premium', price: 450, upkeep: 0, effects: { style: 1 }, art: { sprite: 'headphones', a: '#e30613' } },
  { id: 'smartwatch', cat: 'tech', name: 'Relógio de treino GPS', price: 900, upkeep: 0, effects: { trainXp: 0.02 }, art: { sprite: 'smartwatch', a: '#111111' } },
  { id: 'vr', cat: 'tech', name: 'Simulador de realidade virtual', price: 15000, upkeep: 40, effects: { trainXp: 0.05 }, art: { sprite: 'vr', a: '#ffffff' } },
  { id: 'drone', cat: 'tech', name: 'Drone com câmara 4K', price: 2500, upkeep: 0, effects: { style: 1, sponsor: 0.02 }, art: { sprite: 'drone', a: '#9aa0a6' } },
  { id: 'simRacing', cat: 'tech', name: 'Simulador de corridas', price: 18000, upkeep: 30, effects: { recovery: 0.5, style: 2 }, art: { sprite: 'wheel', a: '#e30613' } },
  { id: 'cinema', cat: 'tech', name: 'Cinema em casa', price: 40000, upkeep: 50, effects: { recovery: 1, style: 3 }, art: { sprite: 'screen', a: '#2b2b2b' } },
  { id: 'stream', cat: 'tech', name: 'Estúdio de streaming', price: 30000, upkeep: 100, effects: { style: 5, sponsor: 0.05 }, art: { sprite: 'mic' } },
];

export const itemDef = (id) => CATALOG.find((i) => i.id === id);

// Sem casa própria vives na residência do clube: só cabe 1 equipamento e 1 carro.
export const RESIDENCE_SPACE = { gym: 1, car: 1 };
export const SPACE_LABEL = { gym: 'equipamentos de treino', car: 'lugares de garagem' };

// Limites para os bens não substituírem o descanso
export const EFFECT_CAPS = { recovery: 5, trainXp: 0.45, injury: -0.5 };

// Quantos itens de cada categoria aparecem na montra
export const SHOWCASE = { gym: 3, car: 3, house: 2, staff: 3, style: 3, tech: 3 };

// Aluguer: preço semanal (já inclui manutenção). ~33 semanas = preço de compra.
export const RENT_RATE = 0.03;
export const rentWeekly = (price) => Math.max(20, Math.round((price * RENT_RATE) / 10) * 10);

export const EFFECT_LABELS = {
  trainXp: (v) => `+${Math.round(v * 100)}% XP de treino`,
  recovery: (v) => `+${v} energia/dia`,
  injury: (v) => `${Math.round(v * 100)}% risco de lesão`,
  injuryHeal: () => 'lesões curam mais depressa',
  style: (v) => `+${v} carisma`,
  sponsor: (v) => `+${Math.round(v * 100)}% propostas de patrocínio`,
};

export function effectText(item) {
  return Object.entries(item.effects).map(([k, v]) => EFFECT_LABELS[k](v)).join(', ');
}
