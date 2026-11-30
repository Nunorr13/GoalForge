// Mapa estilizado das competições: clicar num país mostra as suas ligas e taça.
// Contornos simplificados (lon/lat) desenhados em SVG. Europa à esquerda; América do Norte e do Sul à direita.

export const MAP_COUNTRIES = [
  { id: 'pt', name: 'Portugal', leagues: ['pt1', 'pt2', 'pt3'], cup: 'cup_pt', region: 'eu', poly: [[-9.5, 42.1], [-8.2, 42.1], [-6.2, 41.6], [-6.9, 40.2], [-7.0, 38.9], [-7.4, 37.2], [-8.9, 37.0], [-8.8, 38.7], [-9.5, 38.8], [-8.9, 40.2], [-8.8, 41.5]] },
  { id: 'es', name: 'Espanha', leagues: ['esp', 'esp2'], cup: 'cup_esp', region: 'eu', poly: [[-8.9, 43.7], [-1.8, 43.4], [3.3, 42.4], [3.2, 41.9], [0.8, 40.7], [-0.3, 39.4], [0.2, 38.7], [-0.7, 37.6], [-2.1, 36.7], [-4.4, 36.7], [-5.6, 36.0], [-6.4, 36.8], [-7.4, 37.2], [-7.0, 38.9], [-6.9, 40.2], [-6.2, 41.6], [-8.2, 42.1], [-9.3, 43.0]] },
  { id: 'fr', name: 'França', leagues: ['fra'], cup: 'cup_fra', region: 'eu', poly: [[-4.7, 48.4], [-1.6, 48.6], [1.6, 50.9], [4.2, 49.9], [6.3, 49.4], [8.2, 48.9], [7.6, 47.6], [6.0, 46.3], [7.0, 45.3], [7.5, 43.8], [6.2, 43.1], [3.1, 43.1], [3.0, 42.5], [-1.8, 43.4], [-1.2, 46.0], [-2.5, 47.3]] },
  { id: 'en', name: 'Inglaterra', leagues: ['eng', 'eng2'], cup: 'cup_eng', region: 'eu', poly: [[-5.7, 50.0], [-3.0, 50.6], [1.4, 51.2], [1.7, 52.7], [0.2, 53.5], [-0.6, 54.5], [-1.7, 55.6], [-3.0, 55.0], [-3.2, 54.0], [-3.0, 53.3], [-4.6, 53.3], [-4.2, 52.3], [-5.2, 51.7], [-3.0, 51.4]] },
  { id: 'nl', name: 'Países Baixos', short: 'P. Baixos', label: [0, -4], leagues: ['ned'], cup: 'cup_ned', region: 'eu', poly: [[3.4, 51.4], [4.4, 51.4], [5.9, 50.8], [6.0, 51.8], [7.0, 52.2], [7.2, 53.2], [6.9, 53.5], [5.0, 53.3], [4.7, 52.9], [4.1, 52.0]] },
  { id: 'be', name: 'Bélgica', leagues: ['bel'], cup: 'cup_bel', region: 'eu', poly: [[2.5, 51.1], [3.4, 51.4], [4.4, 51.4], [5.9, 50.8], [6.4, 50.3], [5.8, 49.5], [4.8, 50.0], [4.2, 49.9], [2.6, 50.8]] },
  { id: 'de', name: 'Alemanha', leagues: ['ger', 'ger2'], cup: 'cup_ger', region: 'eu', poly: [[6.0, 51.8], [5.9, 50.8], [6.4, 50.3], [6.3, 49.4], [8.2, 48.9], [7.6, 47.6], [9.6, 47.5], [13.0, 47.5], [13.8, 48.6], [12.1, 50.3], [14.8, 50.9], [14.3, 53.3], [13.8, 54.0], [11.0, 54.0], [9.9, 54.8], [8.6, 54.9], [8.6, 53.5], [7.2, 53.2], [7.0, 52.2]] },
  { id: 'it', name: 'Itália', leagues: ['ita'], cup: 'cup_ita', region: 'eu', poly: [[6.8, 45.9], [7.0, 45.3], [7.5, 43.8], [8.8, 44.4], [10.2, 43.9], [12.4, 41.8], [15.6, 40.1], [15.7, 38.0], [16.1, 38.0], [17.1, 39.0], [16.6, 40.4], [18.5, 40.2], [15.9, 41.9], [13.8, 43.0], [12.3, 44.5], [13.7, 45.7], [12.4, 46.8], [10.4, 46.6], [8.4, 46.5]] },
  { id: 'sco', name: 'Escócia', leagues: ['sco'], cup: 'cup_sco', region: 'eu', poly: [[-1.7, 55.6], [-2.0, 56.0], [-2.6, 56.3], [-1.8, 57.6], [-3.3, 58.6], [-5.0, 58.6], [-6.2, 57.5], [-5.6, 56.3], [-5.8, 55.3], [-5.0, 54.8], [-3.0, 55.0]] },
  { id: 'ie', name: 'Irlanda', leagues: ['irl'], cup: 'cup_irl', region: 'eu', poly: [[-6.0, 52.2], [-6.2, 53.3], [-6.0, 54.0], [-5.5, 54.6], [-6.2, 55.3], [-7.4, 55.4], [-8.5, 54.6], [-10.0, 54.2], [-9.8, 53.2], [-10.3, 52.0], [-9.5, 51.6], [-8.0, 51.8]] },
  { id: 'ch', name: 'Suíça', leagues: ['sui'], cup: 'cup_sui', region: 'eu', label: [0, 2], poly: [[6.0, 46.2], [7.0, 45.9], [8.4, 46.4], [9.0, 45.8], [10.5, 46.5], [10.4, 47.0], [9.6, 47.5], [8.6, 47.8], [7.6, 47.6], [6.9, 47.4], [6.1, 46.6]] },
  { id: 'dk', name: 'Dinamarca', leagues: ['den'], cup: 'cup_den', region: 'eu', poly: [[8.6, 54.9], [9.9, 54.8], [11.0, 54.6], [12.5, 55.0], [12.6, 56.0], [10.6, 56.0], [10.9, 56.5], [10.5, 57.5], [9.8, 57.6], [8.6, 57.1], [8.1, 56.5], [8.1, 55.5]] },
  { id: 'cz', name: 'Chéquia', leagues: ['cze'], cup: 'cup_cze', region: 'eu', poly: [[12.1, 50.3], [14.8, 50.9], [16.3, 50.7], [18.8, 49.9], [17.1, 48.8], [15.0, 49.0], [13.8, 48.6]] },
  { id: 'pl', name: 'Polónia', leagues: ['pol'], cup: 'cup_pol', region: 'eu', poly: [[14.3, 53.3], [14.8, 50.9], [16.3, 50.7], [18.8, 49.9], [19.8, 49.2], [22.7, 49.1], [24.0, 50.5], [23.6, 52.0], [23.5, 53.9], [22.8, 54.4], [19.6, 54.4], [18.6, 54.7], [16.5, 54.5], [14.2, 53.9]] },
  { id: 'us', name: 'Estados Unidos', leagues: ['usa'], cup: 'cup_usa', region: 'na', poly: [[-124.7, 48.4], [-95, 49], [-89.5, 48], [-83, 46], [-82.5, 42], [-79, 43.5], [-75, 45], [-67, 47.3], [-70, 43], [-70.6, 41.6], [-74, 40.5], [-76, 35.5], [-81, 31.5], [-80, 25.5], [-82.7, 28], [-84.5, 30], [-89.5, 30.2], [-94, 29.5], [-97.3, 26], [-99.5, 27.5], [-103, 29], [-106.5, 31.8], [-111, 31.3], [-117.1, 32.5], [-120.6, 34.6], [-124.2, 40.5]] },
  { id: 'br', name: 'Brasil', leagues: ['bra', 'bra2'], cup: 'cup_bra', region: 'sa', poly: [[-50, 5], [-35, -5], [-39, -15], [-41, -22], [-48, -26], [-53, -33], [-55.7, -27.4], [-57.6, -22.0], [-60, -15], [-65, -10], [-70, -9], [-73, -5], [-69, 1], [-60, 5]] },
  { id: 'ar', name: 'Argentina', leagues: ['arg'], cup: 'cup_arg', region: 'sa', poly: [[-57.6, -22.0], [-62.5, -22.2], [-65.7, -22.1], [-67.2, -24.5], [-68.6, -27.0], [-70.0, -30.0], [-70.4, -35.0], [-71.8, -40.0], [-72.3, -45.0], [-73.2, -50.0], [-72.4, -52.0], [-68.6, -52.3], [-67.2, -50.0], [-65.8, -47.5], [-67.5, -46.0], [-64.0, -42.5], [-65.0, -41.0], [-62.2, -39.0], [-57.5, -38.0], [-56.8, -36.4], [-58.4, -34.2], [-58.4, -33.0], [-57.6, -30.2], [-55.7, -27.4], [-53.8, -26.0], [-54.6, -25.6], [-57.6, -25.3]] },
];

// Projeções simples (equiretangulares) para cada região
const EU = { lon: [-11, 25], lat: [59.5, 35.3], x: [12, 508], y: [34, 410] };
const NA = { lon: [-127, -64], lat: [51, 23], x: [556, 744], y: [44, 146] };
const SA = { lon: [-76, -33], lat: [7, -56], x: [586, 714], y: [200, 410] };
const REGIONS = { eu: EU, na: NA, sa: SA };
const proj = (r, [lon, lat]) => [
  r.x[0] + ((lon - r.lon[0]) / (r.lon[1] - r.lon[0])) * (r.x[1] - r.x[0]),
  r.y[0] + ((lat - r.lat[0]) / (r.lat[1] - r.lat[0])) * (r.y[1] - r.y[0]),
];

export function countryOfLeague(lid) {
  return MAP_COUNTRIES.find((c) => c.leagues.includes(lid)) || null;
}

export function mapSvg({ selected, mine, intl }) {
  const shapes = MAP_COUNTRIES.map((c) => {
    const r = REGIONS[c.region] || EU;
    const pts = c.poly.map((p) => proj(r, p));
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length + (c.label?.[0] || 0);
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length + (c.label?.[1] || 0);
    const d = `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')} Z`;
    return `<g class="map-country ${c.id === selected ? 'sel' : ''} ${c.id === mine ? 'mine' : ''}" data-action="map-country" data-id="${c.id}" tabindex="0" role="button" aria-label="${c.name}">
      <path d="${d}"/>
      <text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle">${c.short || c.name}</text>
      ${c.id === mine ? `<g class="map-pin" transform="translate(${cx.toFixed(1)},${(cy - 16).toFixed(1)})"><circle r="9"/><text y="4" text-anchor="middle">⚽</text></g>` : ''}
    </g>`;
  }).join('');
  const panel = (x, y, w, hh) => `<rect class="map-sea" x="${x}" y="${y}" width="${w}" height="${hh}" rx="14"/><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="14" fill="url(#mapgrid)"/>`;
  return `<svg class="map-svg" viewBox="0 0 760 420" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Mapa das competições">
    <defs>
      <pattern id="mapgrid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0 L0 0 0 30" fill="none" class="map-gridline"/></pattern>
    </defs>
    ${panel(0, 0, 520, 420)}
    ${panel(540, 0, 220, 160)}
    ${panel(540, 172, 220, 248)}
    <text class="map-region" x="18" y="26">EUROPA</text>
    <text class="map-region" x="556" y="26">AMÉRICA DO NORTE</text>
    <text class="map-region" x="556" y="196">AMÉRICA DO SUL</text>
    ${shapes}
    <g class="map-intl ${intl ? 'sel' : ''}" data-action="map-country" data-id="intl" role="button" tabindex="0" aria-label="Competições internacionais">
      <rect x="352" y="14" width="156" height="42" rx="21"/>
      <text x="430" y="40" text-anchor="middle">🌍 Internacional</text>
    </g>
  </svg>`;
}
