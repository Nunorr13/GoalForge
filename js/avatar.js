// Gerador de avatar em SVG: cara, olhos, sobrancelhas, cabelo, barba.

export const AVATAR_OPTIONS = {
  skin: { label: 'Tom de pele', values: ['#f6d7c3', '#eac09f', '#d9a27a', '#b97d55', '#8d5a3b', '#5e3a26'] },
  face: { label: 'Cara', values: ['oval', 'redonda', 'quadrada', 'fina'] },
  eyes: { label: 'Olhos', values: ['normais', 'amendoados', 'redondos', 'semicerrados'] },
  eyeColor: { label: 'Cor dos olhos', values: ['#4b2e1e', '#1f1b18', '#3d6e9e', '#4f7a3a', '#9a6b2f'] },
  brows: { label: 'Sobrancelhas', values: ['finas', 'grossas', 'arqueadas', 'retas'] },
  hair: { label: 'Cabelo', values: ['curto', 'rapado', 'topete', 'afro', 'ondulado', 'longo', 'moicano', 'trancas', 'coque', 'careca'] },
  hairColor: { label: 'Cor do cabelo', values: ['#1c1612', '#3b2618', '#6b4426', '#a8763e', '#d9b56a', '#8a2f1a', '#c9c9c9'] },
  beard: { label: 'Barba', values: ['nenhuma', 'por fazer', 'bigode', 'pera', 'curta', 'cheia'] },
  mouth: { label: 'Boca', values: ['sorriso', 'neutra', 'seria'] },
};

export const NAMES = {
  face: { oval: 'Oval', redonda: 'Redonda', quadrada: 'Quadrada', fina: 'Fina' },
  eyes: { normais: 'Normais', amendoados: 'Amendoados', redondos: 'Redondos', semicerrados: 'Semicerrados' },
  brows: { finas: 'Finas', grossas: 'Grossas', arqueadas: 'Arqueadas', retas: 'Retas' },
  hair: { curto: 'Curto', rapado: 'Rapado', topete: 'Topete', afro: 'Afro', ondulado: 'Ondulado', longo: 'Longo', moicano: 'Moicano', trancas: 'Tranças', coque: 'Coque', careca: 'Careca' },
  beard: { nenhuma: 'Nenhuma', 'por fazer': 'Por fazer', bigode: 'Bigode', pera: 'Pêra', curta: 'Curta', cheia: 'Cheia' },
  mouth: { sorriso: 'Sorriso', neutra: 'Neutra', seria: 'Séria' },
};

export function defaultAvatar() {
  return { skin: '#d9a27a', face: 'oval', eyes: 'normais', eyeColor: '#4b2e1e', brows: 'grossas', hair: 'curto', hairColor: '#1c1612', beard: 'nenhuma', mouth: 'sorriso' };
}

export function randomAvatar() {
  const a = {};
  for (const [k, o] of Object.entries(AVATAR_OPTIONS)) a[k] = o.values[Math.floor(Math.random() * o.values.length)];
  return a;
}

let clipSeq = 0;

const FACE = {
  oval: { rx: 56, ry: 70 },
  redonda: { rx: 62, ry: 64 },
  quadrada: { rx: 60, ry: 68, square: true },
  fina: { rx: 50, ry: 72 },
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function facePath(f, cx, cy) {
  if (f.square) {
    const x = cx - f.rx, y = cy - f.ry, w = f.rx * 2, h = f.ry * 2;
    return `M${x + 18},${y} H${x + w - 18} Q${x + w},${y} ${x + w},${y + 24} V${y + h - 40} Q${x + w},${y + h - 6} ${cx + 18},${y + h} H${cx - 18} Q${x},${y + h - 6} ${x},${y + h - 40} V${y + 24} Q${x},${y} ${x + 18},${y} Z`;
  }
  // oval ligeiramente mais estreito no queixo
  const { rx, ry } = f;
  return `M${cx},${cy - ry} C${cx + rx * 0.95},${cy - ry} ${cx + rx * 1.02},${cy - ry * 0.2} ${cx + rx},${cy + ry * 0.15}
    C${cx + rx * 0.95},${cy + ry * 0.7} ${cx + rx * 0.45},${cy + ry} ${cx},${cy + ry}
    C${cx - rx * 0.45},${cy + ry} ${cx - rx * 0.95},${cy + ry * 0.7} ${cx - rx},${cy + ry * 0.15}
    C${cx - rx * 1.02},${cy - ry * 0.2} ${cx - rx * 0.95},${cy - ry} ${cx},${cy - ry} Z`;
}

function eyesSvg(a, cx, y) {
  const xs = [cx - 23, cx + 23];
  return xs.map((x) => {
    switch (a.eyes) {
      case 'amendoados':
        return `<path d="M${x - 11},${y} Q${x},${y - 8} ${x + 11},${y} Q${x},${y + 6} ${x - 11},${y} Z" fill="#fff"/>
          <circle cx="${x}" cy="${y - 0.5}" r="4.6" fill="${a.eyeColor}"/><circle cx="${x}" cy="${y - 0.5}" r="2" fill="#111"/><circle cx="${x + 1.5}" cy="${y - 2}" r="1.1" fill="#fff"/>`;
      case 'redondos':
        return `<circle cx="${x}" cy="${y}" r="8.5" fill="#fff"/>
          <circle cx="${x}" cy="${y}" r="5.4" fill="${a.eyeColor}"/><circle cx="${x}" cy="${y}" r="2.4" fill="#111"/><circle cx="${x + 2}" cy="${y - 2}" r="1.3" fill="#fff"/>`;
      case 'semicerrados':
        return `<path d="M${x - 10},${y} Q${x},${y - 5} ${x + 10},${y} Q${x},${y + 5} ${x - 10},${y} Z" fill="#fff"/>
          <circle cx="${x}" cy="${y + 0.5}" r="4" fill="${a.eyeColor}"/><circle cx="${x}" cy="${y + 0.5}" r="1.8" fill="#111"/>
          <path d="M${x - 11},${y - 1} Q${x},${y - 7} ${x + 11},${y - 1}" stroke="${shade(a.skin, -50)}" stroke-width="2.5" fill="${a.skin}"/>`;
      default:
        return `<ellipse cx="${x}" cy="${y}" rx="10" ry="6.5" fill="#fff"/>
          <circle cx="${x}" cy="${y}" r="4.8" fill="${a.eyeColor}"/><circle cx="${x}" cy="${y}" r="2.2" fill="#111"/><circle cx="${x + 1.6}" cy="${y - 1.6}" r="1.1" fill="#fff"/>`;
    }
  }).join('');
}

function browsSvg(a, cx, y) {
  const c = shade(a.hairColor, a.hairColor === '#c9c9c9' ? -40 : 0);
  const out = [];
  for (const side of [-1, 1]) {
    const x = cx + side * 23;
    const inner = x - side * 11, outer = x + side * 12;
    switch (a.brows) {
      case 'finas':
        out.push(`<path d="M${inner},${y + 1} Q${x},${y - 4} ${outer},${y}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`); break;
      case 'arqueadas':
        out.push(`<path d="M${inner},${y + 2} Q${x - side * 2},${y - 9} ${outer},${y + 1}" stroke="${c}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`); break;
      case 'retas':
        out.push(`<path d="M${inner},${y} L${outer},${y - 1}" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`); break;
      default:
        out.push(`<path d="M${inner},${y + 1} Q${x},${y - 5} ${outer},${y}" stroke="${c}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`);
    }
  }
  return out.join('');
}

function mouthSvg(a, cx, y) {
  const lip = shade(a.skin, -70);
  if (a.mouth === 'sorriso') return `<path d="M${cx - 15},${y - 2} Q${cx},${y + 12} ${cx + 15},${y - 2} Q${cx},${y + 5} ${cx - 15},${y - 2} Z" fill="#7a2e2e"/><path d="M${cx - 11},${y + 0.5} Q${cx},${y + 4} ${cx + 11},${y + 0.5}" stroke="#fff" stroke-width="2.4" fill="none"/>`;
  if (a.mouth === 'seria') return `<path d="M${cx - 12},${y + 2} Q${cx},${y - 2} ${cx + 12},${y + 2}" stroke="${lip}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return `<path d="M${cx - 12},${y} L${cx + 12},${y}" stroke="${lip}" stroke-width="3" stroke-linecap="round"/>`;
}

function beardSvg(a, cx, cy, f, clipId) {
  const c = a.hairColor;
  const bottom = cy + f.ry;
  switch (a.beard) {
    case 'por fazer':
      return `<g clip-path="url(#${clipId})"><path d="M${cx - f.rx},${cy + 12} Q${cx - 30},${cy + 30} ${cx - 20},${cy + 22} Q${cx},${cy + 18} ${cx + 20},${cy + 22} Q${cx + 30},${cy + 30} ${cx + f.rx},${cy + 12} V${bottom + 5} H${cx - f.rx} Z" fill="${c}" opacity="0.28"/></g>`;
    case 'bigode':
      return `<path d="M${cx - 17},${cy + 34} Q${cx},${cy + 24} ${cx + 17},${cy + 34} Q${cx},${cy + 30} ${cx - 17},${cy + 34} Z" fill="${c}"/>`;
    case 'pera':
      return `<path d="M${cx - 14},${cy + 33} Q${cx},${cy + 25} ${cx + 14},${cy + 33} Q${cx},${cy + 30} ${cx - 14},${cy + 33} Z" fill="${c}"/>
        <path d="M${cx - 10},${cy + 50} Q${cx},${cy + 47} ${cx + 10},${cy + 50} L${cx + 7},${bottom - 2} Q${cx},${bottom + 3} ${cx - 7},${bottom - 2} Z" fill="${c}"/>`;
    case 'curta':
      return `<g clip-path="url(#${clipId})"><path d="M${cx - f.rx},${cy + 2} L${cx - f.rx + 10},${cy + 2} Q${cx - 34},${cy + 40} ${cx - 14},${cy + 45} Q${cx},${cy + 40} ${cx + 14},${cy + 45} Q${cx + 34},${cy + 40} ${cx + f.rx - 10},${cy + 2} L${cx + f.rx},${cy + 2} V${bottom + 5} H${cx - f.rx} Z" fill="${c}" opacity="0.85"/></g>
        <path d="M${cx - 17},${cy + 34} Q${cx},${cy + 25} ${cx + 17},${cy + 34} Q${cx},${cy + 30} ${cx - 17},${cy + 34} Z" fill="${c}"/>`;
    case 'cheia':
      return `<g clip-path="url(#${clipId})"><path d="M${cx - f.rx},${cy - 5} L${cx - f.rx + 8},${cy - 5} Q${cx - 36},${cy + 32} ${cx - 15},${cy + 30} Q${cx},${cy + 26} ${cx + 15},${cy + 30} Q${cx + 36},${cy + 32} ${cx + f.rx - 8},${cy - 5} L${cx + f.rx},${cy - 5} V${bottom + 5} H${cx - f.rx} Z" fill="${c}"/></g>
        <path d="M${cx - 18},${cy + 58} Q${cx},${bottom + 14} ${cx + 18},${cy + 58} Z" fill="${c}"/>
        <path d="M${cx - 13},${cy + 37} Q${cx},${cy + 44} ${cx + 13},${cy + 37}" stroke="#7a2e2e" stroke-width="3" fill="none"/>`;
    default:
      return '';
  }
}

function hairBack(a, cx, cy, f) {
  const c = a.hairColor;
  const top = cy - f.ry;
  if (a.hair === 'longo') return `<path d="M${cx - f.rx - 8},${cy - 10} Q${cx - f.rx - 14},${cy + 60} ${cx - f.rx + 4},${cy + 78} L${cx + f.rx - 4},${cy + 78} Q${cx + f.rx + 14},${cy + 60} ${cx + f.rx + 8},${cy - 10} Q${cx},${top - 30} ${cx - f.rx - 8},${cy - 10} Z" fill="${shade(c, -15)}"/>`;
  if (a.hair === 'afro') return `<ellipse cx="${cx}" cy="${top + 28}" rx="${f.rx + 26}" ry="${f.ry * 0.82}" fill="${c}"/>`;
  if (a.hair === 'coque') return `<circle cx="${cx}" cy="${top - 14}" r="17" fill="${c}"/>`;
  return '';
}

function hairFront(a, cx, cy, f, clipId) {
  const c = a.hairColor;
  const top = cy - f.ry;
  const L = cx - f.rx, R = cx + f.rx;
  switch (a.hair) {
    case 'careca':
      return `<ellipse cx="${cx - 18}" cy="${top + 20}" rx="14" ry="7" fill="#fff" opacity="0.18"/>`;
    case 'rapado':
      return `<g clip-path="url(#${clipId})"><path d="M${L - 5},${cy - 12} Q${cx},${top - 30} ${R + 5},${cy - 12} L${R + 5},${top - 10} L${L - 5},${top - 10} Z" fill="${c}" opacity="0.5"/></g>`;
    case 'curto':
      return `<path d="M${L - 3},${cy - 6} Q${L - 6},${top - 4} ${cx},${top - 10} Q${R + 6},${top - 4} ${R + 3},${cy - 6} Q${R - 4},${top + 22} ${cx + 10},${top + 18} Q${cx - 20},${top + 26} ${L + 6},${top + 26} Q${L},${cy - 20} ${L - 3},${cy - 6} Z" fill="${c}"/>`;
    case 'topete':
      return `<path d="M${L - 3},${cy - 6} Q${L - 8},${top - 6} ${cx - 10},${top - 22} Q${cx + 30},${top - 34} ${R + 4},${top + 4} Q${R + 6},${cy - 20} ${R + 3},${cy - 6} Q${R - 6},${top + 20} ${cx + 4},${top + 16} Q${cx - 24},${top + 22} ${L + 6},${top + 28} Q${L},${cy - 20} ${L - 3},${cy - 6} Z" fill="${c}"/>`;
    case 'afro':
      return `<path d="M${L - 10},${cy - 4} Q${L - 18},${top - 6} ${cx},${top - 24} Q${R + 18},${top - 6} ${R + 10},${cy - 4} Q${R},${top + 22} ${cx},${top + 18} Q${L},${top + 22} ${L - 10},${cy - 4} Z" fill="${c}"/>`;
    case 'ondulado': {
      let d = `M${L - 4},${cy - 4} `;
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const x = L - 4 + ((R - L + 8) * i) / n;
        const y = top - 4 + Math.sin((i / n) * Math.PI) * -12;
        d += `Q${x - 6},${y - 12} ${x},${y} `;
      }
      d += `L${R + 4},${cy - 4} Q${R - 4},${top + 22} ${cx},${top + 20} Q${L + 4},${top + 22} ${L - 4},${cy - 4} Z`;
      return `<path d="${d}" fill="${c}"/>`;
    }
    case 'longo':
      return `<path d="M${L - 6},${cy + 10} Q${L - 10},${top - 8} ${cx},${top - 12} Q${R + 10},${top - 8} ${R + 6},${cy + 10} Q${R - 2},${top + 26} ${cx + 6},${top + 16} Q${cx - 6},${top + 30} ${L + 4},${top + 30} Q${L - 2},${cy - 10} ${L - 6},${cy + 10} Z" fill="${c}"/>`;
    case 'moicano':
      return `<g clip-path="url(#${clipId})"><path d="M${L - 5},${cy - 12} Q${cx},${top - 30} ${R + 5},${cy - 12} L${R + 5},${top - 10} L${L - 5},${top - 10} Z" fill="${c}" opacity="0.35"/></g>
        <path d="M${cx - 13},${top + 22} Q${cx - 16},${top - 10} ${cx},${top - 26} Q${cx + 16},${top - 10} ${cx + 13},${top + 22} Q${cx},${top + 16} ${cx - 13},${top + 22} Z" fill="${c}"/>`;
    case 'trancas': {
      let lines = '';
      for (let i = -3; i <= 3; i++) {
        const x = cx + i * 13;
        lines += `<path d="M${x},${top + 24} Q${x + i * 2},${top} ${x + i * 3},${top - 6}" stroke="${shade(c, 25)}" stroke-width="3" fill="none"/>`;
      }
      return `<path d="M${L - 3},${cy - 8} Q${L - 6},${top - 6} ${cx},${top - 10} Q${R + 6},${top - 6} ${R + 3},${cy - 8} Q${R - 4},${top + 26} ${cx},${top + 26} Q${L + 4},${top + 26} ${L - 3},${cy - 8} Z" fill="${c}"/>${lines}`;
    }
    case 'coque':
      return `<path d="M${L - 3},${cy - 6} Q${L - 6},${top - 6} ${cx},${top - 8} Q${R + 6},${top - 6} ${R + 3},${cy - 6} Q${R - 4},${top + 20} ${cx},${top + 14} Q${L + 4},${top + 20} ${L - 3},${cy - 6} Z" fill="${c}"/>`;
    default:
      return '';
  }
}

export function avatarSvg(a, opts = {}) {
  const shirt = opts.shirt || '#2b6cb0';
  const shirt2 = opts.shirt2 || '#ffffff';
  const size = opts.size || 160;
  const f = FACE[a.face] || FACE.oval;
  const cx = 100, cy = 104;
  const clipId = `fc${++clipSeq}`;
  const skinDark = shade(a.skin, -28);
  const fp = facePath(f, cx, cy);
  return `<svg class="avatar" viewBox="0 0 200 240" width="${size}" height="${size * 1.2}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar do jogador">
    <defs><clipPath id="${clipId}"><path d="${fp}"/></clipPath></defs>
    ${hairBack(a, cx, cy, f)}
    <path d="M22,240 Q26,196 70,186 L130,186 Q174,196 178,240 Z" fill="${shirt}"/>
    <path d="M84,186 L100,206 L116,186 Z" fill="${shirt2}"/>
    <rect x="${cx - 17}" y="${cy + f.ry - 22}" width="34" height="${200 - (cy + f.ry - 22) - 2}" fill="${skinDark}"/>
    <ellipse cx="${cx - f.rx + 1}" cy="${cy + 4}" rx="9" ry="14" fill="${skinDark}"/>
    <ellipse cx="${cx + f.rx - 1}" cy="${cy + 4}" rx="9" ry="14" fill="${skinDark}"/>
    <path d="${fp}" fill="${a.skin}"/>
    ${beardSvg(a, cx, cy, f, clipId)}
    ${eyesSvg(a, cx, cy - 4)}
    ${browsSvg(a, cx, cy - 18)}
    <path d="M${cx - 2},${cy + 2} Q${cx - 9},${cy + 20} ${cx - 6},${cy + 22} Q${cx},${cy + 25} ${cx + 7},${cy + 22}" stroke="${shade(a.skin, -45)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    ${a.beard === 'cheia' ? '' : mouthSvg(a, cx, cy + 36)}
    ${hairFront(a, cx, cy, f, clipId)}
  </svg>`;
}
