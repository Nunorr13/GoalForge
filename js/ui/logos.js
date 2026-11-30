// Logótipos das marcas, gerados em SVG (sem imagens): forma pela categoria, cores pelo nome, iniciais da marca.
import { BRANDS } from '../data/content.js';

function hash(str) {
  let x = 2166136261;
  for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); }
  return x >>> 0;
}

// Iniciais: primeiras letras das palavras "fortes" (ignora artigos, travessões e parêntesis)
function initials(name) {
  const words = name.replace(/\(.*?\)/g, '').split(/[\s—-]+/).filter((w) => w && !/^(de|da|do|e|the|&)$/i.test(w));
  const letters = words.slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return letters || name[0].toUpperCase();
}

// Forma do fundo para cada categoria (viewBox 0 0 40 40)
const SHAPES = {
  circle: '<circle cx="20" cy="20" r="18"/>',
  round: '<rect x="2" y="2" width="36" height="36" rx="10"/>',
  hex: '<path d="M20 2 L36 11 L36 29 L20 38 L4 29 L4 11 Z"/>',
  shield: '<path d="M20 2 L36 7 L35 22 C33 31 27 35 20 38 C13 35 7 31 5 22 L4 7 Z"/>',
  diamond: '<path d="M20 1 L39 20 L20 39 L1 20 Z"/>',
  heart: '<path d="M20 37 C8 28 2 21 2 13 C2 7 7 3 12 3 C16 3 19 6 20 9 C21 6 24 3 28 3 C33 3 38 7 38 13 C38 21 32 28 20 37 Z"/>',
  arch: '<path d="M4 38 L4 18 C4 8 11 2 20 2 C29 2 36 8 36 18 L36 38 Z"/>',
  drop: '<path d="M20 2 C28 13 35 20 35 27 C35 34 28 38 20 38 C12 38 5 34 5 27 C5 20 12 13 20 2 Z"/>',
};

const CAT_SHAPE = {
  chuteiras: 'round', bebidas: 'drop', relogios: 'circle', automoveis: 'shield', roupa: 'diamond', tecnologia: 'round',
  banco: 'hex', comida: 'circle', funeraria: 'arch', cripto: 'hex', saude: 'shield', encontros: 'heart', seguros: 'shield', beleza: 'circle',
};

// Pequeno detalhe decorativo por categoria
const CAT_DECOR = {
  chuteiras: (c) => `<path d="M6 30 Q20 22 34 10" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>`,
  relogios: (c) => [0, 90, 180, 270].map((a) => `<rect x="19" y="4" width="2" height="4" fill="${c}" transform="rotate(${a} 20 20)" opacity=".8"/>`).join(''),
  tecnologia: (c) => `<rect x="28" y="6" width="5" height="5" fill="${c}" opacity=".7"/>`,
  cripto: (c) => `<circle cx="20" cy="20" r="13" stroke="${c}" stroke-width="1.5" fill="none" stroke-dasharray="3 2" opacity=".7"/>`,
  banco: (c) => `<rect x="9" y="31" width="22" height="2" fill="${c}" opacity=".7"/>`,
  saude: (c) => `<path d="M30 5 h3 v3 h3 v3 h-3 v3 h-3 v-3 h-3 v-3 h3 Z" fill="${c}" opacity=".8"/>`,
  funeraria: (c) => `<path d="M20 6 v8 M16.5 9 h7" stroke="${c}" stroke-width="1.6" opacity=".7"/>`,
};

export function brandLogo(brandId, size = 36) {
  const b = BRANDS.find((x) => x.id === brandId);
  if (!b) return '';
  const hv = hash(b.id);
  const hue = hv % 360;
  const loud = (b.controversy || 0) >= 40; // marcas polémicas = cores berrantes
  const bg = `hsl(${hue} ${loud ? 90 : 55}% ${loud ? 50 : 38}%)`;
  const bg2 = `hsl(${(hue + 40) % 360} ${loud ? 95 : 60}% ${loud ? 40 : 28}%)`;
  const fg = loud && hue > 40 && hue < 200 ? '#111' : '#fff';
  const ini = initials(b.name);
  const shape = SHAPES[CAT_SHAPE[b.cat] || 'circle'];
  const gid = `lg-${b.id}-${size}`;
  const decor = (CAT_DECOR[b.cat] || (() => ''))(fg);
  const fs = ini.length > 1 ? 14 : 18;
  return `<svg class="brand-logo" width="${size}" height="${size}" viewBox="0 0 40 40" role="img" aria-label="Logótipo ${b.name.replace(/"/g, '')}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
    <g fill="url(#${gid})" stroke="rgba(0,0,0,.25)" stroke-width="1">${shape}</g>
    ${decor}
    <text x="20" y="${21 + fs / 3}" text-anchor="middle" font-size="${fs}" font-weight="900" font-family="system-ui, sans-serif" fill="${fg}" letter-spacing="-.5">${ini}</text>
  </svg>`;
}
