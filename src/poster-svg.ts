const { ACCENT_HEX, PALETTE } = require('./poster-data.ts');

interface MapPin {
  id: number;
  label: string;
  lon: number;
  lat: number;
  accent: 'vermilion' | 'prussian' | 'aegean' | 'ochre' | 'plum';
  dx?: number;
  dy?: number;
}

type ArtworkId =
  | 'trading-23-5'
  | 'guiana-remains'
  | 'gambia-marbles'
  | 'el-nino-heat'
  | 'scs-health'
  | 'f1-paris';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Equirectangular projection tuned for clean Swiss editorial framing below compact header bar
const MAP_W = 404;
const MAP_H = 184;
const LON_MIN = -170;
const LON_MAX = 180;
const LAT_MAX = 75;
const LAT_MIN = -56;

function projectLonLat(lon: number, lat: number): { x: number; y: number } {
  const x = 6 + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (MAP_W - 12);
  const y = 21 + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (MAP_H - 28);
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

function geoPoly(coords: ReadonlyArray<readonly [number, number]>): string {
  return (
    coords
      .map(([lon, lat], idx) => {
        const { x, y } = projectLonLat(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

// Accurate simplified landmass polygons in [lon, lat]
const LANDMASSES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // North America + Central America
  [
    [-166, 65], [-160, 71], [-140, 70], [-125, 70], [-110, 68], [-94, 64],
    [-82, 63], [-78, 53], [-66, 60], [-56, 52], [-64, 44], [-70, 41],
    [-76, 35], [-81, 25], [-83, 30], [-90, 29], [-97, 26], [-96, 19],
    [-87, 21], [-88, 16], [-83, 14], [-83, 9], [-78, 8], [-81, 7],
    [-86, 10], [-93, 15], [-105, 19], [-110, 24], [-117, 32], [-124, 40],
    [-125, 49], [-136, 58], [-152, 60], [-163, 55],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-22, 70], [-18, 74], [-40, 74], [-58, 72], [-55, 65],
  ],
  // Cuba / Greater Antilles
  [
    [-85, 22], [-74, 20], [-76, 22], [-83, 23],
  ],
  // South America
  [
    [-78, 9], [-71, 12], [-61, 10], [-52, 5], [-49, 0], [-35, -6],
    [-38, -14], [-41, -22], [-49, -27], [-54, -35], [-63, -41], [-66, -49],
    [-68, -55], [-74, -52], [-74, -40], [-71, -30], [-70, -18], [-81, -5],
    [-80, 1],
  ],
  // UK & Ireland
  [
    [-6, 50], [1, 51], [1, 55], [-3, 58], [-6, 57], [-5, 53],
  ],
  // Iceland
  [
    [-24, 65], [-14, 66], [-14, 64], [-23, 64],
  ],
  // Continental Europe & Scandinavia
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54],
    [10, 58], [5, 61], [11, 66], [20, 70], [31, 70], [40, 66],
    [52, 68], [60, 68], [60, 52], [45, 47], [38, 45], [30, 46],
    [28, 41], [23, 37], [19, 40], [15, 38], [12, 44], [6, 43],
    [0, 39], [-5, 36],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-10, 31], [-5, 36], [10, 37], [12, 33],
    [25, 32], [32, 31], [38, 22], [43, 12], [51, 11], [47, 4],
    [40, -5], [40, -15], [35, -24], [28, -33], [18, -34], [14, -22],
    [12, -12], [9, -1], [9, 4], [2, 6], [-8, 5], [-15, 11],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -13], [48, -13], [44, -19],
  ],
  // Asia + Arabian Peninsula + India + SE Asia
  [
    [27, 41], [36, 42], [42, 41], [48, 45], [53, 45], [60, 52],
    [60, 68], [75, 72], [105, 74], [135, 71], [170, 66], [162, 58],
    [142, 54], [136, 44], [129, 35], [125, 39], [120, 39], [122, 31],
    [118, 24], [108, 21], [109, 12], [104, 10], [103, 1], [100, 6],
    [98, 16], [91, 22], [87, 21], [80, 8], [76, 10], [72, 21],
    [66, 25], [57, 25], [50, 30], [56, 24], [60, 22], [53, 16],
    [44, 13], [35, 29], [35, 36], [27, 37],
  ],
  // Sri Lanka
  [
    [80, 9], [82, 7], [80, 6],
  ],
  // Japan
  [
    [130, 32], [135, 34], [140, 36], [142, 41], [145, 44], [141, 44], [137, 37], [131, 34],
  ],
  // Philippines
  [
    [120, 18], [123, 14], [126, 7], [122, 7], [120, 14],
  ],
  // Borneo
  [
    [109, 1], [116, 6], [119, 1], [115, -3], [111, -3],
  ],
  // Sumatra & Java
  [
    [95, 5], [104, -5], [114, -8], [112, -8], [102, -6], [95, 2],
  ],
  // New Guinea
  [
    [131, -2], [141, -3], [150, -10], [146, -10], [137, -6], [132, -4],
  ],
  // Australia
  [
    [114, -22], [122, -18], [131, -12], [136, -12], [142, -11], [146, -18],
    [153, -27], [150, -37], [141, -38], [135, -34], [124, -34], [115, -34],
    [113, -27],
  ],
  // New Zealand
  [
    [173, -35], [178, -38], [174, -41], [167, -46], [171, -43], [174, -39],
  ],
];

function renderWorldMapSvg(pins: MapPin[]): string {
  const graticuleLines: string[] = [];
  for (let lon = -150; lon <= 150; lon += 30) {
    const top = projectLonLat(lon, LAT_MAX);
    const bot = projectLonLat(lon, LAT_MIN);
    graticuleLines.push(
      `<line x1="${top.x}" y1="18" x2="${bot.x}" y2="${MAP_H - 4}" stroke="#CFDCE8" stroke-width="0.65" />`,
    );
  }
  for (const lat of [60, 30, 0, -30]) {
    const left = projectLonLat(LON_MIN, lat);
    const right = projectLonLat(LON_MAX, lat);
    const isEquator = lat === 0;
    graticuleLines.push(
      `<line x1="4" y1="${left.y}" x2="${MAP_W - 4}" y2="${right.y}" stroke="${
        isEquator ? '#9AB4CA' : '#CFDCE8'
      }" stroke-width="${isEquator ? '0.9' : '0.65'}" ${
        isEquator ? 'stroke-dasharray="3,2.5"' : ''
      } />`,
    );
  }

  const landPaths = LANDMASSES.map(
    (poly) =>
      `<path d="${geoPoly(poly)}" fill="${PALETTE.land}" stroke="${PALETTE.coast}" stroke-width="0.85" stroke-linejoin="round" />`,
  ).join(`
      `);

  // El Nino equatorial Pacific warm anomaly band near pin 8
  const enLeft = projectLonLat(-155, 4);
  const enRight = projectLonLat(-85, -5);
  const elNinoBand = `
      <ellipse cx="${((enLeft.x + enRight.x) / 2).toFixed(1)}" cy="${(
    (enLeft.y + enRight.y) / 2
  ).toFixed(1)}" rx="36" ry="8" fill="${PALETTE.vermilion}" opacity="0.16" />
      <path d="M${(enLeft.x + 6).toFixed(1)},${(enLeft.y + 4).toFixed(1)} Q${(
    (enLeft.x + enRight.x) / 2
  ).toFixed(1)},${(enLeft.y - 1).toFixed(1)} ${(enRight.x - 4).toFixed(1)},${(
    enLeft.y + 4
  ).toFixed(1)}" fill="none" stroke="${PALETTE.vermilion}" stroke-width="1" stroke-dasharray="2.5,2" opacity="0.55" />`;

  // Oceania marker: Australia (Bondi/Sydney) & Fiji connected with subtle stem to Oceania colophon
  const auPt = projectLonLat(151.2, -33.9);
  const fjPt = projectLonLat(175.5, -18.0);
  const oceaniaMarkup = `
      <g id="oceania-marker" aria-label="Oceania coverage: Australia and Fiji">
        <!-- Soft arc linking Australia & Fiji -->
        <path d="M${auPt.x},${auPt.y} Q${((auPt.x + fjPt.x) / 2 - 2).toFixed(1)},${(
    (auPt.y + fjPt.y) / 2 - 5
  ).toFixed(1)} ${fjPt.x},${fjPt.y}" fill="none" stroke="${PALETTE.aegean}" stroke-width="1.05" stroke-dasharray="2.2,1.8" opacity="0.85" />
        <!-- Soft leader from AU/FJ badge to Sydney and faint stem toward Oceania colophon -->
        <line x1="355" y1="164" x2="${auPt.x}" y2="${auPt.y}" stroke="${PALETTE.aegean}" stroke-width="0.95" opacity="0.85" />
        <line x1="341" y1="176" x2="341" y2="183.5" stroke="${PALETTE.aegean}" stroke-width="1" stroke-dasharray="1.8,1.5" opacity="0.7" />
        <!-- Australia (Bondi Beach) teal-gold diamond pin -->
        <circle cx="${auPt.x}" cy="${auPt.y}" r="7.5" fill="none" stroke="${PALETTE.ochre}" stroke-width="0.9" opacity="0.55" />
        <polygon points="${auPt.x},${(auPt.y - 5.4).toFixed(1)} ${(auPt.x + 5.4).toFixed(1)},${auPt.y} ${auPt.x},${(auPt.y + 5.4).toFixed(1)} ${(auPt.x - 5.4).toFixed(1)},${auPt.y}" fill="${PALETTE.aegean}" stroke="${PALETTE.paper}" stroke-width="1.2" />
        <polygon points="${auPt.x},${(auPt.y - 2.3).toFixed(1)} ${(auPt.x + 2.3).toFixed(1)},${auPt.y} ${auPt.x},${(auPt.y + 2.3).toFixed(1)} ${(auPt.x - 2.3).toFixed(1)},${auPt.y}" fill="${PALETTE.goldLight}" />
        <!-- Fiji South Pacific teal-gold diamond -->
        <polygon points="${fjPt.x},${(fjPt.y - 3.8).toFixed(1)} ${(fjPt.x + 3.8).toFixed(1)},${fjPt.y} ${fjPt.x},${(fjPt.y + 3.8).toFixed(1)} ${(fjPt.x - 3.8).toFixed(1)},${fjPt.y}" fill="${PALETTE.aegean}" stroke="${PALETTE.paper}" stroke-width="1" />
        <circle cx="${fjPt.x}" cy="${fjPt.y}" r="1.4" fill="${PALETTE.goldLight}" />
        <!-- Crisp AU/FJ indicator badge in open ocean south of Australia -->
        <rect x="323" y="163" width="36" height="13" rx="1.5" fill="${PALETTE.aegean}" stroke="${PALETTE.goldLight}" stroke-width="0.9" />
        <text x="341" y="172.2" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="8" font-weight="700" letter-spacing="0.4" fill="${PALETTE.paper}">AU/FJ</text>
      </g>`;

  const pinMarkup = pins
    .map((pin) => {
      const base = projectLonLat(pin.lon, pin.lat);
      const cx = Number((base.x + (pin.dx ?? 0)).toFixed(1));
      const cy = Number((base.y + (pin.dy ?? 0)).toFixed(1));
      const color = ACCENT_HEX[pin.accent];
      const hasOffset = (pin.dx ?? 0) !== 0 || (pin.dy ?? 0) !== 0;
      const leader = hasOffset
        ? `<line x1="${base.x}" y1="${base.y}" x2="${cx}" y2="${cy}" stroke="${color}" stroke-width="1" opacity="0.88" />
           <circle cx="${base.x}" cy="${base.y}" r="1.9" fill="${color}" />`
        : '';
      return `
      <g class="map-pin" data-pin-id="${pin.id}" data-cx="${cx}" data-cy="${cy}">
        ${leader}
        <circle cx="${cx}" cy="${cy}" r="8.5" fill="${color}" stroke="${PALETTE.paper}" stroke-width="1.75" />
        <text x="${cx}" y="${(cy + 3.3).toFixed(1)}" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="${
          pin.id >= 10 ? '8.4' : '9.4'
        }" font-weight="700" fill="#FFFFFF">${pin.id}</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${MAP_H}" width="${MAP_W}" height="${MAP_H}" role="img" aria-label="World Dispatch Map showing 10 stories plus Oceania marker across all six continents">
    <defs>
      <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E4ECF3" />
        <stop offset="55%" stop-color="#ECF2F7" />
        <stop offset="100%" stop-color="#DEE8F0" />
      </linearGradient>
    </defs>
    <rect x="0.75" y="0.75" width="${MAP_W - 1.5}" height="${MAP_H - 1.5}" fill="url(#oceanGrad)" stroke="#C3B8A3" stroke-width="1.2" />
    <g id="graticule">
      ${graticuleLines.join(`
      `)}
    </g>
    <g id="landmasses">
      ${landPaths}
    </g>
    <g id="climate-anomaly">
      ${elNinoBand}
    </g>
    ${oceaniaMarkup}
    <!-- Compact full-width editorial header bar leaving North America and all landmasses 100% unobstructed -->
    <g id="map-header">
      <rect x="0.75" y="0.75" width="${MAP_W - 1.5}" height="17" fill="${PALETTE.prussian}" />
      <text x="9" y="12.5" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="9.2" font-weight="700" letter-spacing="0.9" fill="${PALETTE.paper}">GLOBAL DISPATCH · 1–10</text>
      <!-- Tiny matching Oceania teal-gold diamond legend mark + Six Continents Covered -->
      <polygon points="274,6.2 277.2,9.4 274,12.6 270.8,9.4" fill="${PALETTE.aegean}" stroke="${PALETTE.goldLight}" stroke-width="0.9" />
      <text x="395" y="12.4" text-anchor="end" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="8.4" font-weight="700" letter-spacing="0.55" fill="${PALETTE.goldLight}">SIX CONTINENTS COVERED</text>
    </g>
    <!-- Mini Swiss compass rose in open South Pacific ocean -->
    <g id="compass" transform="translate(23, 159)" opacity="0.82">
      <circle cx="0" cy="0" r="8.8" fill="${PALETTE.paper}" fill-opacity="0.45" stroke="${PALETTE.prussian}" stroke-width="0.75" />
      <polygon points="0,-8.5 2.1,-1.8 0,-3 -2.1,-1.8" fill="${PALETTE.vermilion}" />
      <polygon points="0,8.5 2.1,1.8 0,3 -2.1,1.8" fill="${PALETTE.prussian}" />
      <polygon points="8.5,0 1.8,2.1 3,0 1.8,-2.1" fill="${PALETTE.prussian}" />
      <polygon points="-8.5,0 -1.8,2.1 -3,0 -1.8,-2.1" fill="${PALETTE.prussian}" />
      <text x="0" y="-10.5" text-anchor="middle" font-family="Georgia, serif" font-size="6.4" font-weight="700" fill="${PALETTE.prussian}">N</text>
    </g>
    <g id="pins">
      ${pinMarkup}
    </g>
  </svg>`;
}

function renderHeroHormuzSvg(badgeText: string): string {
  const W = 572;
  const H = 222;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Editorial illustration of five oil tankers ablaze in the Strait of Hormuz and the 24th Doha Forum">
    <defs>
      <linearGradient id="hormuzSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C3D4E0" />
        <stop offset="48%" stop-color="#EBD9B9" />
        <stop offset="86%" stop-color="#F2C894" />
        <stop offset="100%" stop-color="#E7A86C" />
      </linearGradient>
      <linearGradient id="hormuzSea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1A6E7D" />
        <stop offset="45%" stop-color="#144B69" />
        <stop offset="100%" stop-color="#0E2542" />
      </linearGradient>
      <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#FBE07B" />
        <stop offset="42%" stop-color="#EC6E26" />
        <stop offset="100%" stop-color="#C83E2B" />
      </linearGradient>
      <radialGradient id="fireUnderbelly" cx="50%" cy="78%" r="65%">
        <stop offset="0%" stop-color="#F7A13B" stop-opacity="0.88" />
        <stop offset="52%" stop-color="#D95326" stop-opacity="0.52" />
        <stop offset="100%" stop-color="#2B323E" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="smokeCharcoal" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="#1E2530" stop-opacity="0.94" />
        <stop offset="55%" stop-color="#364150" stop-opacity="0.86" />
        <stop offset="100%" stop-color="#5B6778" stop-opacity="0.58" />
      </linearGradient>
      <linearGradient id="smokeSlate" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="#485466" stop-opacity="0.72" />
        <stop offset="65%" stop-color="#6B7789" stop-opacity="0.5" />
        <stop offset="100%" stop-color="#8B96A6" stop-opacity="0.22" />
      </linearGradient>
      <clipPath id="heroClip">
        <rect x="0" y="0" width="${W}" height="${H}" />
      </clipPath>
    </defs>

    <g clip-path="url(#heroClip)">
      <!-- Atmospheric Japanese woodblock sky -->
      <rect x="0" y="0" width="${W}" height="122" fill="url(#hormuzSky)" />
      <!-- Horizontal woodblock cloud bands -->
      <path d="M0,26 Q90,18 180,27 T360,24 T572,28 L572,40 Q470,35 370,41 T180,38 T0,42 Z" fill="#FAF6EE" opacity="0.28" />
      <path d="M0,58 Q120,51 240,60 T480,55 L572,58 L572,70 Q440,65 310,71 T0,69 Z" fill="#FAF6EE" opacity="0.22" />
      <!-- Low hazy sun glow behind Hormuz -->
      <circle cx="294" cy="96" r="36" fill="#FAF1D6" opacity="0.72" />
      <circle cx="294" cy="96" r="24" fill="#FFF7E2" opacity="0.82" />

      <!-- Distant northern shoreline (Iranian coast / Zagros ridge) -->
      <path d="M0,108 L46,96 L94,88 L142,95 L188,83 L242,97 L292,104 L344,98 L394,86 L450,94 L506,89 L572,96 L572,118 L0,118 Z" fill="#7D6B5D" />
      <path d="M0,111 L52,102 L112,96 L168,103 L228,96 L288,107 L356,101 L426,95 L498,100 L572,103 L572,118 L0,118 Z" fill="#5D514B" opacity="0.75" />

      <!-- Layered Strait of Hormuz sea -->
      <rect x="0" y="114" width="${W}" height="108" fill="url(#hormuzSea)" />

      <!-- Woodblock sea current bands & wave crests -->
      <path d="M0,126 Q72,120 144,126 T288,125 T432,127 T572,124" fill="none" stroke="#76BAC4" stroke-width="1.3" opacity="0.52" />
      <path d="M0,144 Q90,136 180,144 T360,143 T572,145" fill="none" stroke="#5AA4B2" stroke-width="1.5" opacity="0.44" />
      <path d="M0,168 Q110,158 220,169 T440,166 T572,171" fill="none" stroke="#FAF6EE" stroke-width="1.3" opacity="0.3" />
      <path d="M0,194 Q95,184 190,196 T380,192 T572,198" fill="none" stroke="#FAF6EE" stroke-width="1.6" opacity="0.26" />
      <!-- Stylized foaming woodblock wave arcs in foreground -->
      <path d="M22,208 Q36,196 52,204 Q66,194 82,206 Q98,197 114,209" fill="none" stroke="#FAF6EE" stroke-width="2" opacity="0.42" stroke-linecap="round" />
      <path d="M238,212 Q256,200 274,209 Q292,199 310,211" fill="none" stroke="#FAF6EE" stroke-width="2" opacity="0.38" stroke-linecap="round" />

      <!-- ORGANIC LAYERED WOODBLOCK BILLOWING SMOKE CLOUDS (varied heights drifting naturally rightward) -->
      <!-- Plume 1 (Tanker 1, distant left, moderate height) -->
      <g id="smoke-1">
        <!-- Trailing slate-grey drifting puffs -->
        <g fill="url(#smokeSlate)">
          <ellipse cx="122" cy="54" rx="22" ry="9" />
          <ellipse cx="144" cy="48" rx="18" ry="7.5" opacity="0.7" />
          <circle cx="106" cy="64" r="11" />
        </g>
        <!-- Layered warm-charcoal billows -->
        <g fill="url(#smokeCharcoal)" opacity="0.84">
          <circle cx="80" cy="96" r="9.5" />
          <circle cx="86" cy="84" r="11.5" />
          <circle cx="96" cy="72" r="12.5" />
          <ellipse cx="110" cy="61" rx="14" ry="9.5" />
        </g>
        <!-- Soft orange fireglow underbelly -->
        <ellipse cx="81" cy="100" rx="12" ry="7" fill="url(#fireUnderbelly)" />
      </g>

      <!-- Plume 4 (Tanker 4, distant mid-right, lower compact cloud) -->
      <g id="smoke-4">
        <g fill="url(#smokeSlate)">
          <ellipse cx="426" cy="68" rx="24" ry="8.5" />
          <ellipse cx="450" cy="62" rx="17" ry="6.5" opacity="0.6" />
        </g>
        <g fill="url(#smokeCharcoal)" opacity="0.8">
          <circle cx="375" cy="99" r="9.5" />
          <circle cx="384" cy="87" r="12" />
          <circle cx="398" cy="77" r="13" />
          <ellipse cx="414" cy="71" rx="14" ry="9" />
        </g>
        <ellipse cx="376" cy="103" rx="12" ry="7.5" fill="url(#fireUnderbelly)" />
      </g>

      <!-- Plume 2 (Tanker 2, mid-left tall billowing woodblock cloud) -->
      <g id="smoke-2">
        <!-- Trailing soft slate-grey upper wisps -->
        <g fill="url(#smokeSlate)">
          <ellipse cx="238" cy="36" rx="28" ry="11" />
          <ellipse cx="268" cy="30" rx="22" ry="8.5" opacity="0.65" />
          <circle cx="212" cy="48" r="15" />
        </g>
        <!-- Main warm-charcoal billowing cloud puffs -->
        <g fill="url(#smokeCharcoal)">
          <circle cx="168" cy="106" r="13" />
          <circle cx="176" cy="90" r="16" />
          <circle cx="163" cy="84" r="12" opacity="0.88" />
          <circle cx="188" cy="73" r="17" />
          <circle cx="204" cy="58" r="16.5" />
          <ellipse cx="226" cy="45" rx="19" ry="12" />
        </g>
        <!-- Darker soot swirl core & warm orange fireglow underbelly -->
        <circle cx="170" cy="102" r="10.5" fill="#1C222C" opacity="0.72" />
        <ellipse cx="172" cy="111" rx="19" ry="10.5" fill="url(#fireUnderbelly)" />
      </g>

      <!-- Plume 3 (Tanker 3, center hero towering layered cloud) -->
      <g id="smoke-3">
        <!-- Wide drifting upper slate-grey canopy -->
        <g fill="url(#smokeSlate)">
          <ellipse cx="364" cy="24" rx="34" ry="12" />
          <ellipse cx="402" cy="19" rx="26" ry="9" opacity="0.62" />
          <circle cx="332" cy="38" r="17" />
        </g>
        <!-- Layered dark warm-charcoal billowing puffs -->
        <g fill="url(#smokeCharcoal)">
          <circle cx="288" cy="112" r="15.5" />
          <circle cx="277" cy="98" r="13" opacity="0.9" />
          <circle cx="298" cy="93" r="18.5" />
          <circle cx="312" cy="74" r="19" />
          <circle cx="296" cy="68" r="13.5" opacity="0.82" />
          <circle cx="328" cy="55" r="18" />
          <ellipse cx="348" cy="39" rx="21" ry="13.5" />
        </g>
        <!-- Deep charcoal pocket & glowing amber-orange underbelly above flame -->
        <circle cx="290" cy="106" r="12" fill="#181E27" opacity="0.74" />
        <ellipse cx="292" cy="119" rx="23" ry="12" fill="url(#fireUnderbelly)" />
      </g>

      <!-- Plume 5 (Tanker 5, foreground right billowing lower cloud clearing Doha medallion) -->
      <g id="smoke-5">
        <g fill="url(#smokeSlate)">
          <ellipse cx="478" cy="98" rx="26" ry="9.5" />
          <ellipse cx="508" cy="93" rx="20" ry="7.5" opacity="0.58" />
        </g>
        <g fill="url(#smokeCharcoal)" opacity="0.92">
          <circle cx="418" cy="138" r="12.5" />
          <circle cx="428" cy="123" r="15" />
          <circle cx="416" cy="118" r="10.5" opacity="0.86" />
          <circle cx="442" cy="111" r="15.5" />
          <ellipse cx="462" cy="103" rx="17.5" ry="11" />
        </g>
        <ellipse cx="420" cy="144" rx="18" ry="9.5" fill="url(#fireUnderbelly)" />
      </g>

      <!-- SHIMMERING FIRE REFLECTIONS ON PRUSSIAN-TEAL SEA BENEATH EACH BURNING HULL -->
      <!-- Reflection 1 -->
      <g opacity="0.62">
        <ellipse cx="78" cy="128" rx="17" ry="2.2" fill="#F29F3D" opacity="0.55" />
        <line x1="66" y1="132" x2="90" y2="132" stroke="#F8C964" stroke-width="1.3" stroke-linecap="round" opacity="0.5" />
        <line x1="71" y1="136" x2="86" y2="136" stroke="#E86A28" stroke-width="1.1" stroke-linecap="round" opacity="0.38" />
      </g>
      <!-- Reflection 4 -->
      <g opacity="0.58">
        <ellipse cx="374" cy="131" rx="19" ry="2.2" fill="#F29F3D" opacity="0.52" />
        <line x1="362" y1="135" x2="387" y2="135" stroke="#F8C964" stroke-width="1.3" stroke-linecap="round" opacity="0.46" />
        <line x1="367" y1="139" x2="382" y2="139" stroke="#E86A28" stroke-width="1.1" stroke-linecap="round" opacity="0.34" />
      </g>
      <!-- Reflection 2 -->
      <g>
        <ellipse cx="168" cy="155" rx="44" ry="4.2" fill="#E86A28" opacity="0.34" />
        <line x1="142" y1="154" x2="196" y2="154" stroke="#FBD576" stroke-width="1.8" stroke-linecap="round" opacity="0.62" />
        <line x1="148" y1="159" x2="189" y2="159" stroke="#F29F3D" stroke-width="1.6" stroke-linecap="round" opacity="0.52" />
        <line x1="155" y1="164" x2="184" y2="164" stroke="#E86A28" stroke-width="1.4" stroke-linecap="round" opacity="0.42" />
        <line x1="161" y1="169" x2="177" y2="169" stroke="#C83E2B" stroke-width="1.2" stroke-linecap="round" opacity="0.32" />
      </g>
      <!-- Reflection 3 (hero center) -->
      <g>
        <ellipse cx="288" cy="173" rx="54" ry="5.2" fill="#E86A28" opacity="0.38" />
        <line x1="256" y1="171" x2="322" y2="171" stroke="#FDE293" stroke-width="2.2" stroke-linecap="round" opacity="0.68" />
        <line x1="262" y1="177" x2="315" y2="177" stroke="#F29F3D" stroke-width="1.8" stroke-linecap="round" opacity="0.56" />
        <line x1="270" y1="183" x2="308" y2="183" stroke="#E86A28" stroke-width="1.5" stroke-linecap="round" opacity="0.44" />
        <line x1="276" y1="189" x2="302" y2="189" stroke="#F5B454" stroke-width="1.3" stroke-linecap="round" opacity="0.36" />
        <line x1="282" y1="195" x2="296" y2="195" stroke="#C83E2B" stroke-width="1.1" stroke-linecap="round" opacity="0.28" />
      </g>
      <!-- Reflection 5 -->
      <g>
        <ellipse cx="414" cy="187" rx="44" ry="4.4" fill="#E86A28" opacity="0.36" />
        <line x1="388" y1="186" x2="442" y2="186" stroke="#FBD576" stroke-width="1.9" stroke-linecap="round" opacity="0.64" />
        <line x1="395" y1="191" x2="435" y2="191" stroke="#F29F3D" stroke-width="1.6" stroke-linecap="round" opacity="0.52" />
        <line x1="402" y1="196" x2="429" y2="196" stroke="#E86A28" stroke-width="1.4" stroke-linecap="round" opacity="0.4" />
        <line x1="408" y1="201" x2="422" y2="201" stroke="#C83E2B" stroke-width="1.2" stroke-linecap="round" opacity="0.3" />
      </g>

      <!-- 5 SILHOUETTED OIL TANKERS + VERMILION-AMBER FIRE PLUMES -->
      <!-- Tanker 1 (distant left) -->
      <g transform="translate(52, 118)">
        <path d="M0,7 L44,7 L48,2 L39,2 L39,-3 L33,-3 L33,2 L6,2 L2,5 Z" fill="#182B44" />
        <path d="M22,2 C18,-8 25,-16 28,-22 C31,-14 36,-8 31,2 Z" fill="url(#flameGrad)" />
      </g>

      <!-- Tanker 4 (distant mid-right) -->
      <g transform="translate(348, 121)">
        <path d="M0,7 L48,7 L52,2 L42,2 L42,-4 L35,-4 L35,2 L6,2 L2,5 Z" fill="#182B44" />
        <path d="M20,2 C16,-9 23,-17 27,-24 C31,-15 36,-8 30,2 Z" fill="url(#flameGrad)" />
      </g>

      <!-- Tanker 2 (mid-left prominent) -->
      <g transform="translate(116, 137)">
        <path d="M2,13 L94,13 L102,4 L84,4 L84,-5 L74,-5 L74,4 L10,4 L0,7 Z" fill="#0F2038" />
        <rect x="4" y="11" width="90" height="2.4" fill="${PALETTE.vermilion}" />
        <rect x="76" y="-3" width="6" height="2" fill="#FAF6EE" opacity="0.85" />
        <path d="M40,4 C34,-12 44,-26 52,-38 C56,-22 65,-16 62,-4 C68,-12 72,-6 66,4 Z" fill="url(#flameGrad)" />
        <path d="M46,4 C44,-7 50,-16 53,-22 C56,-14 60,-7 57,4 Z" fill="#FFF1B8" opacity="0.92" />
      </g>

      <!-- Tanker 3 (center hero tanker) -->
      <g transform="translate(226, 152)">
        <path d="M4,16 L112,16 L122,4 L98,4 L98,-8 L85,-8 L85,4 L12,4 L0,8 Z" fill="#0B192E" />
        <rect x="6" y="13.5" width="106" height="2.8" fill="${PALETTE.vermilion}" />
        <line x1="38" y1="4" x2="38" y2="-4" stroke="#0B192E" stroke-width="2" />
        <rect x="88" y="-5" width="7" height="2.2" fill="#FAF6EE" opacity="0.88" />
        <path d="M48,4 C39,-15 52,-32 61,-46 C67,-28 78,-20 74,-4 C82,-14 86,-6 78,4 Z" fill="url(#flameGrad)" />
        <path d="M55,4 C53,-9 60,-19 63,-27 C67,-17 71,-8 67,4 Z" fill="#FFF3C4" opacity="0.94" />
      </g>

      <!-- Tanker 5 (foreground right-mid) -->
      <g transform="translate(362, 169)">
        <path d="M2,14 L96,14 L104,4 L86,4 L86,-6 L75,-6 L75,4 L10,4 L0,8 Z" fill="#0F2038" />
        <rect x="4" y="11.5" width="92" height="2.5" fill="${PALETTE.vermilion}" />
        <rect x="78" y="-3.5" width="6" height="2" fill="#FAF6EE" opacity="0.85" />
        <path d="M40,4 C34,-12 45,-25 53,-36 C58,-21 66,-15 62,-4 C68,-11 72,-5 66,4 Z" fill="url(#flameGrad)" />
        <path d="M47,4 C46,-7 51,-15 54,-20 C57,-13 60,-6 57,4 Z" fill="#FFF1B8" opacity="0.92" />
      </g>

      <!-- Dramatic foreground Musandam Peninsula / Strait shoreline curve (bottom right) -->
      <path d="M454,222 C474,202 496,192 522,184 C542,178 558,174 572,170 L572,222 Z" fill="#C9A87C" />
      <path d="M476,222 C494,208 518,198 548,190 L572,185 L572,222 Z" fill="#A58258" />
      <path d="M454,222 C474,202 496,192 522,184 C542,178 558,174 572,170" fill="none" stroke="#FAF6EE" stroke-width="1.6" opacity="0.7" />
      <text x="562" y="213" text-anchor="end" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1" fill="#FAF6EE" opacity="0.94">STRAIT OF HORMUZ</text>

      <!-- Upper-right Architectural Medallion: 24th Doha Forum -->
      <g transform="translate(508, 62)">
        <circle cx="0" cy="0" r="46" fill="${PALETTE.prussian}" stroke="${PALETTE.paper}" stroke-width="2.5" />
        <circle cx="0" cy="0" r="41" fill="none" stroke="${PALETTE.goldLight}" stroke-width="0.9" opacity="0.75" />
        <!-- Subtle globe meridian arcs -->
        <ellipse cx="0" cy="-2" rx="26" ry="26" fill="none" stroke="#5383A6" stroke-width="0.8" opacity="0.55" />
        <ellipse cx="0" cy="-2" rx="13" ry="26" fill="none" stroke="#5383A6" stroke-width="0.8" opacity="0.55" />
        <line x1="-26" y1="-2" x2="26" y2="-2" stroke="#5383A6" stroke-width="0.8" opacity="0.55" />
        <!-- Stylized Doha dome & Museum of Islamic Art stepped geometry -->
        <path d="M-24,14 L24,14 L24,8 L18,8 L18,0 L12,0 L12,-7 C12,-16 6,-22 0,-24 C-6,-22 -12,-16 -12,-7 L-12,0 L-18,0 L-18,8 L-24,8 Z" fill="${PALETTE.paper}" />
        <rect x="-4" y="2" width="8" height="12" rx="4" fill="${PALETTE.prussian}" />
        <rect x="-15" y="4" width="4" height="7" rx="2" fill="${PALETTE.aegean}" />
        <rect x="11" y="4" width="4" height="7" rx="2" fill="${PALETTE.aegean}" />
        <!-- Diplomatic olive branches framing lower arc -->
        <path d="M-28,22 Q-14,31 0,29 Q14,31 28,22" fill="none" stroke="${PALETTE.goldLight}" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="-18" cy="24" r="2.2" fill="${PALETTE.goldLight}" />
        <circle cx="-9" cy="28" r="2.2" fill="${PALETTE.goldLight}" />
        <circle cx="9" cy="28" r="2.2" fill="${PALETTE.goldLight}" />
        <circle cx="18" cy="24" r="2.2" fill="${PALETTE.goldLight}" />
        <!-- Medallion caption -->
        <text x="0" y="-29" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="0.9" fill="${PALETTE.goldLight}">24TH FORUM</text>
        <text x="0" y="37" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="8.2" font-weight="700" letter-spacing="1.2" fill="${PALETTE.paper}">DOHA</text>
      </g>

      <!-- Editorial Lead Badge [1] MIDDLE EAST · LEAD -->
      <g transform="translate(10, 10)">
        <rect x="0" y="0" width="24" height="22" fill="${PALETTE.vermilion}" />
        <text x="12" y="15.5" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">1</text>
        <rect x="24" y="0" width="136" height="22" fill="${PALETTE.prussian}" />
        <text x="92" y="14.6" text-anchor="middle" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="10.2" font-weight="700" letter-spacing="1" fill="${PALETTE.paper}">${escapeXml(badgeText)}</text>
      </g>

      <!-- Crisp archival border -->
      <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" fill="none" stroke="#C3B8A3" stroke-width="1.5" />
    </g>
  </svg>`;
}

function renderPanelArtwork(artworkId: ArtworkId): string {
  const W = 320;
  const H = 102;

  switch (artworkId) {
    case 'trading-23-5':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="23/5 U.S. stock trading clock and global market arcs">
        <defs>
          <linearGradient id="finBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0F2440" />
            <stop offset="100%" stop-color="#1B4168" />
          </linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#finBg)" />
        <!-- Subtle grid -->
        <path d="M0,26 H320 M0,52 H320 M0,78 H320" stroke="#FAF6EE" stroke-width="0.5" opacity="0.12" />
        <!-- Wall Street classical pediment & columns on left -->
        <g transform="translate(14, 24)" fill="#E7D8BE" opacity="0.94">
          <polygon points="0,18 36,2 72,18" fill="#F3EAD8" />
          <rect x="2" y="18" width="68" height="4" fill="#D5C4A1" />
          <rect x="8" y="22" width="7" height="42" />
          <rect x="23" y="22" width="7" height="42" />
          <rect x="42" y="22" width="7" height="42" />
          <rect x="57" y="22" width="7" height="42" />
          <rect x="0" y="64" width="72" height="6" fill="#C9B38A" />
        </g>
        <!-- Global timezone arc & larger high-contrast TYO / LON / NYC labels -->
        <path d="M22,19 Q160,-2 298,19" fill="none" stroke="${PALETTE.goldLight}" stroke-width="1.4" stroke-dasharray="3,2.5" opacity="0.78" />
        <circle cx="95" cy="12" r="2.2" fill="${PALETTE.goldLight}" />
        <circle cx="204" cy="11.5" r="2.2" fill="${PALETTE.goldLight}" />
        <circle cx="274" cy="16" r="2.2" fill="#F8FAFC" />
        <text x="101" y="18" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="10.4" font-weight="700" fill="#F8FAFC" letter-spacing="0.9">TYO</text>
        <text x="210" y="18" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="10.4" font-weight="700" fill="#F8FAFC" letter-spacing="0.9">LON</text>
        <text x="280" y="18" font-family="Bahnschrift, 'Segoe UI', Arial, sans-serif" font-size="10.4" font-weight="700" fill="#F8FAFC" letter-spacing="0.9">NYC</text>
        <!-- Central 23/5 Wall Street Clock Dial -->
        <g transform="translate(160, 57)">
          <circle cx="0" cy="0" r="35" fill="#FAF6EE" stroke="#B87314" stroke-width="2.6" />
          <!-- 23-hour sweep arc (345 degrees) -->
          <path d="M 0,-29 A 29,29 0 1,1 -7.5,-28" fill="none" stroke="${PALETTE.ochre}" stroke-width="4.8" stroke-linecap="round" />
          <circle cx="0" cy="-29" r="2.8" fill="${PALETTE.vermilion}" />
          <text x="0" y="5" text-anchor="middle" font-family="Bahnschrift, Georgia, serif" font-size="19.5" font-weight="700" fill="${PALETTE.prussian}">23/5</text>
          <text x="0" y="18" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="7.6" font-weight="700" letter-spacing="0.8" fill="${PALETTE.ochre}">HOURS</text>
        </g>
        <!-- Candlestick chart on right -->
        <g transform="translate(216, 28)">
          <line x1="12" y1="36" x2="12" y2="62" stroke="#85C7D0" stroke-width="1.6" />
          <rect x="8" y="42" width="8" height="14" fill="#52B0BE" />
          <line x1="28" y1="28" x2="28" y2="57" stroke="${PALETTE.goldLight}" stroke-width="1.6" />
          <rect x="24" y="34" width="8" height="17" fill="${PALETTE.goldLight}" />
          <line x1="44" y1="22" x2="44" y2="50" stroke="#E86A28" stroke-width="1.6" />
          <rect x="40" y="30" width="8" height="13" fill="${PALETTE.vermilion}" />
          <line x1="60" y1="14" x2="60" y2="44" stroke="#85C7D0" stroke-width="1.6" />
          <rect x="56" y="20" width="8" height="17" fill="#52B0BE" />
          <line x1="76" y1="6" x2="76" y2="38" stroke="${PALETTE.goldLight}" stroke-width="1.6" />
          <rect x="72" y="11" width="8" height="19" fill="${PALETTE.goldLight}" />
          <polyline points="12,46 28,39 44,36 60,24 76,14" fill="none" stroke="#F8FAFC" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
        </g>
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;

    case 'guiana-remains':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ceremonial Kali'na woven cloth, maraca, rainforest palms and Maroni River dusk">
        <defs>
          <linearGradient id="guianaSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3E2852" />
            <stop offset="55%" stop-color="#76496D" />
            <stop offset="100%" stop-color="#D78E5A" />
          </linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#guianaSky)" />
        <!-- Dusk sun & six ceremonial memorial stars for the six ancestors -->
        <circle cx="160" cy="54" r="18" fill="#F8D89A" opacity="0.84" />
        <g fill="#FFF5DC">
          <circle cx="104" cy="19" r="2.2" /><circle cx="126" cy="13" r="2.2" />
          <circle cx="149" cy="10" r="2.2" /><circle cx="171" cy="10" r="2.2" />
          <circle cx="194" cy="13" r="2.2" /><circle cx="216" cy="19" r="2.2" />
        </g>
        <!-- Rainforest canopy silhouettes framing both Maroni River banks -->
        <path d="M0,61 Q18,38 36,52 Q54,32 74,49 Q92,38 110,54 L126,61 L0,61 Z" fill="#231630" />
        <path d="M194,61 L210,53 Q228,36 248,50 Q268,31 288,48 Q304,38 320,52 L320,61 Z" fill="#231630" />
        <!-- Subtle rainforest palm trees & curving palm fronds framing both riverbanks -->
        <!-- Left bank palms -->
        <g stroke="#1A1026" stroke-linecap="round" fill="none">
          <path d="M14,61 Q18,40 24,22" stroke-width="2.4" />
          <path d="M24,22 Q10,16 2,23 M24,22 Q14,10 6,11 M24,22 Q26,8 36,11 M24,22 Q36,16 42,24 M24,22 Q32,26 36,34" stroke-width="1.6" />
          <path d="M98,61 Q101,47 106,35" stroke-width="1.8" />
          <path d="M106,35 Q96,30 88,35 M106,35 Q100,25 94,25 M106,35 Q113,26 121,30 M106,35 Q116,34 122,42" stroke-width="1.35" />
        </g>
        <!-- Right bank palms -->
        <g stroke="#1A1026" stroke-linecap="round" fill="none">
          <path d="M222,61 Q218,47 213,35" stroke-width="1.8" />
          <path d="M213,35 Q204,31 196,36 M213,35 Q208,26 200,27 M213,35 Q220,25 228,29 M213,35 Q223,34 229,41" stroke-width="1.35" />
          <path d="M306,61 Q302,42 296,24" stroke-width="2.4" />
          <path d="M296,24 Q282,18 274,25 M296,24 Q288,12 279,13 M296,24 Q304,11 314,14 M296,24 Q310,19 318,26 M296,24 Q306,29 312,37" stroke-width="1.6" />
        </g>
        <!-- Serene Maroni River water -->
        <rect x="0" y="60" width="${W}" height="24" fill="#2B3756" />
        <path d="M116,66 H204 M128,72 H192 M142,78 H178" stroke="#F8D89A" stroke-width="1.7" stroke-linecap="round" opacity="0.68" />
        <!-- Traditional carved maraca on left -->
        <g transform="translate(58, 54) rotate(-22)">
          <rect x="-3" y="10" width="6" height="25" rx="2.5" fill="#D9A86C" stroke="#231630" stroke-width="1.2" />
          <ellipse cx="0" cy="0" rx="13" ry="15" fill="#B87314" stroke="#FAF6EE" stroke-width="1.4" />
          <path d="M-11,-2 L0,-7 L11,-2 M-11,4 L0,9 L11,4" fill="none" stroke="#FAF6EE" stroke-width="1.3" />
          <path d="M-5,-15 L-11,-25 L-3,-19 L0,-28 L3,-19 L11,-25 L5,-15" fill="${PALETTE.vermilion}" />
        </g>
        <!-- 1892 - 2026 emblem on right -->
        <g transform="translate(226, 56)">
          <rect x="0" y="0" width="76" height="21" fill="#231630" opacity="0.9" stroke="#F2C15A" stroke-width="1" />
          <text x="38" y="14.2" text-anchor="middle" font-family="Bahnschrift, Georgia, serif" font-size="10.4" font-weight="700" fill="#FAF6EE" letter-spacing="0.5">1892 → 2026</text>
        </g>
        <!-- Woven Kali'na kamisa ceremonial red-gold geometric cloth along bottom -->
        <rect x="0" y="83" width="${W}" height="19" fill="${PALETTE.vermilion}" />
        <rect x="0" y="85.5" width="${W}" height="2" fill="${PALETTE.goldLight}" />
        <rect x="0" y="97.5" width="${W}" height="2" fill="${PALETTE.goldLight}" />
        <path d="M0,92.5 L12,88.5 L24,92.5 L36,96.5 L48,92.5 L60,88.5 L72,92.5 L84,96.5 L96,92.5 L108,88.5 L120,92.5 L132,96.5 L144,92.5 L156,88.5 L168,92.5 L180,96.5 L192,92.5 L204,88.5 L216,92.5 L228,96.5 L240,92.5 L252,88.5 L264,92.5 L276,96.5 L288,92.5 L300,88.5 L312,92.5 L320,95.5" fill="none" stroke="#FAF6EE" stroke-width="1.6" />
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;

    case 'gambia-marbles':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Hand dropping glass marble into Gambian painted metal ballot drum">
        <rect width="${W}" height="${H}" fill="#F3E8D2" />
        <!-- Clean refined woodblock radial sun backdrop -->
        <circle cx="160" cy="54" r="62" fill="#E8D8B8" opacity="0.68" />
        <circle cx="160" cy="54" r="42" fill="#F0E3C8" opacity="0.55" />
        <!-- Background ballot drums (left and right) -->
        <g transform="translate(34, 44)">
          <rect x="0" y="10" width="56" height="48" rx="3" fill="${PALETTE.vermilion}" stroke="${PALETTE.prussian}" stroke-width="1.4" />
          <ellipse cx="28" cy="10" rx="28" ry="6.5" fill="#E26452" stroke="${PALETTE.prussian}" stroke-width="1.4" />
          <rect x="0" y="27" width="56" height="9" fill="#FAF6EE" opacity="0.9" />
          <ellipse cx="28" cy="10" rx="8.5" ry="2.5" fill="${PALETTE.prussian}" />
        </g>
        <g transform="translate(230, 44)">
          <rect x="0" y="10" width="56" height="48" rx="3" fill="${PALETTE.ochre}" stroke="${PALETTE.prussian}" stroke-width="1.4" />
          <ellipse cx="28" cy="10" rx="28" ry="6.5" fill="#DDA043" stroke="${PALETTE.prussian}" stroke-width="1.4" />
          <rect x="0" y="27" width="56" height="9" fill="#FAF6EE" opacity="0.9" />
          <ellipse cx="28" cy="10" rx="8.5" ry="2.5" fill="${PALETTE.prussian}" />
        </g>
        <!-- Hero center Aegean Teal Gambian ballot drum -->
        <g transform="translate(120, 40)">
          <rect x="0" y="11" width="80" height="51" rx="4" fill="${PALETTE.aegean}" stroke="${PALETTE.prussian}" stroke-width="1.8" />
          <ellipse cx="40" cy="11" rx="40" ry="8.5" fill="#2A8C9C" stroke="${PALETTE.prussian}" stroke-width="1.8" />
          <!-- Metal drum ribs -->
          <line x1="1" y1="29" x2="79" y2="29" stroke="#FAF6EE" stroke-width="2" opacity="0.82" />
          <line x1="1" y1="47" x2="79" y2="47" stroke="#0E4450" stroke-width="2" opacity="0.65" />
          <!-- Funnel slot -->
          <ellipse cx="40" cy="11" rx="11.5" ry="3.6" fill="${PALETTE.prussian}" />
          <text x="40" y="42.5" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="10.2" font-weight="700" letter-spacing="1.3" fill="#FAF6EE">VOTE</text>
        </g>
        <!-- Stylized hand reaching from upper left dropping gleaming glass marble -->
        <path d="M56,0 L114,0 L144,17 C150,20 152,25 146,27 L132,23 L142,30 C146,32 144,36 139,35 L114,25 L84,20 L56,12 Z" fill="#5A3928" stroke="#2D1A10" stroke-width="1.2" />
        <!-- Clean marble drop trajectory -->
        <line x1="160" y1="27" x2="160" y2="47" stroke="${PALETTE.prussian}" stroke-width="1.5" stroke-dasharray="2.5,2" />
        <!-- Gleaming glass voting marble -->
        <circle cx="160" cy="28" r="8" fill="#1C8C9E" stroke="${PALETTE.prussian}" stroke-width="1.5" />
        <path d="M155.5,25.5 Q160,21.5 164.5,26.5" fill="none" stroke="#FAF6EE" stroke-width="1.9" stroke-linecap="round" />
        <circle cx="157.2" cy="24.5" r="2.1" fill="#FFFFFF" />
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;

    case 'el-nino-heat':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="El Nino warm Pacific anomaly with foaming flood waves and 34 degree thermometer">
        <defs>
          <linearGradient id="ninoSky" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#D4E3ED" />
            <stop offset="50%" stop-color="#F6D9B2" />
            <stop offset="100%" stop-color="#F2B488" />
          </linearGradient>
          <linearGradient id="warmSea" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#155D6B" />
            <stop offset="48%" stop-color="#D45735" />
            <stop offset="100%" stop-color="#C83E2B" />
          </linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#ninoSky)" />
        <!-- Blazing El Nino sun on right -->
        <circle cx="216" cy="29" r="19" fill="#E8772E" opacity="0.88" />
        <circle cx="216" cy="29" r="11.5" fill="#FCE098" />
        <!-- Storm clouds & heavy rain on left -->
        <path d="M16,25 C16,14 29,9 38,14 C45,6 62,7 68,16 C78,15 86,21 84,29 L18,29 Z" fill="#354E6B" />
        <g stroke="#244266" stroke-width="1.6" stroke-linecap="round" opacity="0.78">
          <line x1="25" y1="33" x2="20" y2="45" /><line x1="39" y1="33" x2="34" y2="45" />
          <line x1="53" y1="33" x2="48" y2="45" /><line x1="67" y1="33" x2="62" y2="45" />
          <line x1="79" y1="33" x2="74" y2="43" />
        </g>
        <!-- Flooded coastal roofs on left -->
        <polygon points="15,69 30,55 45,69" fill="${PALETTE.prussian}" />
        <polygon points="50,71 63,59 76,71" fill="#2A466B" />
        <!-- Warm Pacific thermal band & flood surge -->
        <path d="M0,62 Q44,48 88,63 T176,59 T260,65 L320,63 L320,102 L0,102 Z" fill="url(#warmSea)" />
        <!-- Crisp foaming woodblock flood wave crests beneath the rain cloud -->
        <path d="M4,66 C14,54 28,53 38,63 C46,55 60,55 69,65 C77,58 88,58 96,67" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" opacity="0.94" />
        <path d="M14,75 C26,65 40,65 52,75 C64,66 78,66 90,76" fill="none" stroke="#FAF6EE" stroke-width="2.2" stroke-linecap="round" opacity="0.88" />
        <g fill="#FFFFFF" opacity="0.92">
          <circle cx="24" cy="54" r="2" /><circle cx="32" cy="52" r="1.6" />
          <circle cx="55" cy="55" r="2" /><circle cx="82" cy="57" r="1.8" />
        </g>
        <!-- Thermal wave lines extending right -->
        <path d="M90,76 Q134,68 178,78 T268,78 T320,76" fill="none" stroke="#FAF6EE" stroke-width="1.8" opacity="0.68" />
        <path d="M10,91 Q54,81 98,91 T186,89 T270,92" fill="none" stroke="#F8D29B" stroke-width="1.6" opacity="0.68" />
        <!-- High-contrast EL NIÑO PEAK badge -->
        <rect x="96" y="34" width="90" height="19" rx="1" fill="#A62115" stroke="#FAF6EE" stroke-width="1.2" />
        <text x="141" y="47" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="9.6" font-weight="700" letter-spacing="0.85" fill="#FFFFFF">EL NIÑO PEAK</text>
        <!-- Crisp vertical thermometer + 34°C badge on right -->
        <g transform="translate(284, 12)">
          <rect x="-7.5" y="0" width="15" height="63" rx="7.5" fill="#FAF6EE" stroke="${PALETTE.prussian}" stroke-width="2" />
          <circle cx="0" cy="68" r="12.5" fill="${PALETTE.vermilion}" stroke="${PALETTE.prussian}" stroke-width="2" />
          <rect x="-3.8" y="11" width="7.6" height="54" rx="3.8" fill="${PALETTE.vermilion}" />
          <circle cx="-3.2" cy="64.5" r="2.8" fill="#FAF6EE" opacity="0.72" />
        </g>
        <g transform="translate(218, 63)">
          <rect x="0" y="0" width="48" height="24" fill="${PALETTE.prussian}" stroke="#FAF6EE" stroke-width="1.2" />
          <text x="24" y="16.5" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="14" font-weight="700" fill="#F2C15A">34°C</text>
        </g>
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;

    case 'scs-health':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="South China Sea water-cannon maritime clash and Pacific WHO medical shield">
        <defs>
          <linearGradient id="scsSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C4D8E6" />
            <stop offset="100%" stop-color="#EBF2F7" />
          </linearGradient>
          <linearGradient id="cannonJet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.96" />
            <stop offset="55%" stop-color="#C9F2FA" stop-opacity="0.88" />
            <stop offset="100%" stop-color="#7ADBF0" stop-opacity="0.92" />
          </linearGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#scsSky)" />
        <!-- Deep Prussian & Aegean South China Sea -->
        <rect x="0" y="61" width="${W}" height="41" fill="${PALETTE.prussian}" />
        <path d="M0,70 Q40,65 80,70 T160,69 T240,71 T320,68" fill="none" stroke="#5AA7B5" stroke-width="1.7" opacity="0.65" />
        <path d="M0,85 Q55,79 110,86 T220,84 T320,87" fill="none" stroke="#FAF6EE" stroke-width="1.3" opacity="0.35" />

        <!-- Larger Coast Guard vessel (left) -->
        <g transform="translate(8, 44)">
          <path d="M0,24 L78,24 L90,13 L64,13 L58,4 L34,4 L30,13 L4,13 Z" fill="#3B4D63" stroke="#112A4A" stroke-width="1.2" />
          <rect x="40" y="6.5" width="13" height="3.2" fill="#FAF6EE" />
          <line x1="73" y1="13" x2="82" y2="7" stroke="${PALETTE.vermilion}" stroke-width="2.6" stroke-linecap="round" />
        </g>

        <!-- Dynamic arched solid translucent white-cyan water-cannon jet + spray splash -->
        <g id="water-cannon">
          <!-- Outer translucent cyan mist sheath -->
          <path d="M88,51 Q130,13 173,53 Q132,26 88,53 Z" fill="#6CD4EA" opacity="0.46" />
          <!-- Solid tapered translucent white-cyan pressurized stream -->
          <path d="M88,51 Q130,16 172,53 L169,56 Q131,24 89,52.6 Z" fill="url(#cannonJet)" />
          <!-- Crisp luminous white core highlight -->
          <path d="M89,51.5 Q130,19 170,53" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.95" />
          <!-- Bursting impact spray splash across bow of Philippine vessel -->
          <g fill="#FFFFFF" opacity="0.92">
            <circle cx="171" cy="53" r="8.5" />
            <circle cx="163" cy="46" r="5.5" />
            <circle cx="179" cy="45" r="6" />
            <circle cx="171" cy="39" r="4.5" />
            <circle cx="185" cy="51" r="4.5" />
          </g>
          <g fill="#B5EEF8" opacity="0.88">
            <circle cx="157" cy="41" r="2.5" />
            <circle cx="166" cy="33" r="2.2" />
            <circle cx="177" cy="32" r="2.4" />
            <circle cx="187" cy="38" r="2.6" />
            <circle cx="192" cy="46" r="2" />
          </g>
          <g stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.9">
            <line x1="168" y1="45" x2="159" y2="35" />
            <line x1="173" y1="44" x2="173" y2="30" />
            <line x1="178" y1="45" x2="188" y2="34" />
          </g>
        </g>

        <!-- Philippine patrol ship (center-right) -->
        <g transform="translate(154, 51)">
          <path d="M4,18 L66,18 L75,10 L52,10 L47,2 L30,2 L27,10 L0,10 Z" fill="#FAF6EE" stroke="${PALETTE.prussian}" stroke-width="1.4" />
          <polygon points="10,11 18,11 14,17 6,17" fill="${PALETTE.vermilion}" />
          <polygon points="19,11 26,11 22,17 15,17" fill="${PALETTE.aegean}" />
        </g>

        <!-- Clean balanced Pacific Health / WHO shield vignette on upper right -->
        <g transform="translate(274, 38)">
          <circle cx="0" cy="0" r="28" fill="${PALETTE.prussian}" stroke="${PALETTE.paper}" stroke-width="2" />
          <path d="M0,-17 L14,-11 L14,1 C14,11 6.5,16.5 0,19.5 C-6.5,16.5 -14,11 -14,1 L-14,-11 Z" fill="${PALETTE.aegean}" stroke="#FAF6EE" stroke-width="1.5" />
          <rect x="-2.8" y="-8.5" width="5.6" height="17" fill="#FAF6EE" />
          <rect x="-8.5" y="-2.8" width="17" height="5.6" fill="#FAF6EE" />
        </g>
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;

    case 'f1-paris':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Formula 1 car at Yas Marina Abu Dhabi twilight arch and Paris Breaking World Finals silhouette">
        <defs>
          <linearGradient id="yasSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#112A4A" />
            <stop offset="58%" stop-color="#284266" />
            <stop offset="100%" stop-color="#6B4A5F" />
          </linearGradient>
          <radialGradient id="parisSpot" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stop-color="#4DC4D4" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#112A4A" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#yasSky)" />
        <!-- Yas Marina illuminated geometric sweeping arch -->
        <path d="M40,68 Q138,4 242,68" fill="none" stroke="#4DC4D4" stroke-width="4.8" opacity="0.9" />
        <path d="M56,68 Q140,17 226,68" fill="none" stroke="${PALETTE.goldLight}" stroke-width="2.1" stroke-dasharray="5,3" opacity="0.86" />
        <!-- Asphalt track & red-white kerbs -->
        <rect x="0" y="68" width="${W}" height="34" fill="#1B2432" />
        <g>
          <rect x="0" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="22" y="68" width="22" height="4.8" fill="#FAF6EE" />
          <rect x="44" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="66" y="68" width="22" height="4.8" fill="#FAF6EE" />
          <rect x="88" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="110" y="68" width="22" height="4.8" fill="#FAF6EE" />
          <rect x="132" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="154" y="68" width="22" height="4.8" fill="#FAF6EE" />
          <rect x="176" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="198" y="68" width="22" height="4.8" fill="#FAF6EE" />
          <rect x="220" y="68" width="22" height="4.8" fill="${PALETTE.vermilion}" />
          <rect x="242" y="68" width="16" height="4.8" fill="#FAF6EE" />
        </g>

        <!-- Checkered flag accent on upper left -->
        <g transform="translate(11, 11)">
          <rect x="0" y="0" width="32" height="20" fill="#FAF6EE" stroke="#112A4A" stroke-width="1" />
          <rect x="0" y="0" width="8" height="6.6" fill="#112A4A" />
          <rect x="16" y="0" width="8" height="6.6" fill="#112A4A" />
          <rect x="8" y="6.6" width="8" height="6.6" fill="#112A4A" />
          <rect x="24" y="6.6" width="8" height="6.6" fill="#112A4A" />
          <rect x="0" y="13.2" width="8" height="6.8" fill="#112A4A" />
          <rect x="16" y="13.2" width="8" height="6.8" fill="#112A4A" />
          <text x="16" y="32" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="8.6" font-weight="700" fill="${PALETTE.goldLight}">POLE</text>
        </g>

        <!-- Speed streaks -->
        <line x1="14" y1="83" x2="64" y2="83" stroke="${PALETTE.goldLight}" stroke-width="2.2" stroke-linecap="round" />
        <line x1="28" y1="90" x2="70" y2="90" stroke="#4DC4D4" stroke-width="1.6" stroke-linecap="round" />

        <!-- Enlarged sleek Red Bull-inspired F1 silhouette speeding right -->
        <g transform="translate(74, 59) scale(1.13)">
          <!-- Rear wing -->
          <rect x="2" y="4" width="12" height="12" fill="${PALETTE.vermilion}" />
          <rect x="4" y="6" width="8" height="3" fill="${PALETTE.goldLight}" />
          <!-- Chassis body -->
          <path d="M12,18 L32,10 L62,8 L96,15 L128,20 L138,23 L12,23 Z" fill="#142B55" stroke="#FAF6EE" stroke-width="0.9" />
          <!-- Gold & vermilion racing livery stripe -->
          <path d="M46,12 L78,13 L118,20 L100,21 L62,15 Z" fill="${PALETTE.vermilion}" />
          <polygon points="116,18 134,21 124,22 110,20" fill="${PALETTE.goldLight}" />
          <!-- Driver helmet & halo -->
          <path d="M56,11 Q66,5 76,12" fill="none" stroke="#FAF6EE" stroke-width="1.6" />
          <circle cx="64" cy="11" r="3.2" fill="${PALETTE.goldLight}" />
          <!-- Front & rear Pirelli tyres -->
          <circle cx="24" cy="23" r="9.2" fill="#0F172A" stroke="#FAF6EE" stroke-width="1.6" />
          <circle cx="24" cy="23" r="4.1" fill="${PALETTE.vermilion}" />
          <circle cx="110" cy="23" r="8.8" fill="#0F172A" stroke="#FAF6EE" stroke-width="1.6" />
          <circle cx="110" cy="23" r="3.9" fill="${PALETTE.vermilion}" />
        </g>

        <!-- Paris Eiffel & Breaking World Finals vignette on right -->
        <g transform="translate(254, 8)">
          <rect x="0" y="0" width="58" height="86" fill="#0E223D" opacity="0.95" stroke="${PALETTE.goldLight}" stroke-width="1.2" />
          <rect x="1" y="1" width="56" height="84" fill="url(#parisSpot)" />
          <!-- Eiffel Tower silhouette -->
          <path d="M29,6 L26,26 L20,44 L13,56 L20,56 Q29,45 38,56 L45,56 L38,44 L32,26 Z" fill="${PALETTE.goldLight}" opacity="0.88" />
          <rect x="20" y="34" width="18" height="2.2" fill="#0E223D" />
          <rect x="23" y="23" width="12" height="2" fill="#0E223D" />
          <!-- Crisp stage floor line -->
          <line x1="6" y1="68" x2="52" y2="68" stroke="#4DC4D4" stroke-width="1.2" opacity="0.8" />
          <!-- Dynamic breakdancer silhouette (iconic one-hand freeze pose) -->
          <g fill="#FAF6EE" stroke="#0E223D" stroke-width="0.6" stroke-linejoin="round" stroke-linecap="round">
            <!-- Head tilted low near floor -->
            <circle cx="24" cy="60.5" r="3.1" />
            <!-- Supporting plant arm on stage -->
            <path d="M29,57.5 L29.5,67.5" stroke="#FAF6EE" stroke-width="2.6" />
            <!-- Outstretched balance arm -->
            <path d="M29,55.5 L39,59.5" stroke="#FAF6EE" stroke-width="2.3" />
            <!-- Tilted torso -->
            <path d="M26.5,57 L33.5,48.5" stroke="#FAF6EE" stroke-width="4.6" />
            <!-- High kicked straight leg & dynamic bent freeze leg -->
            <path d="M33.5,48.5 L45,38.5" stroke="#FAF6EE" stroke-width="3" />
            <path d="M33.5,48.5 L22,42 L15,49" fill="none" stroke="#FAF6EE" stroke-width="3" />
          </g>
          <text x="29" y="80" text-anchor="middle" font-family="Bahnschrift, Arial, sans-serif" font-size="8.6" font-weight="700" letter-spacing="1" fill="#FAF6EE">PARIS</text>
        </g>
        <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="#C8BDA7" stroke-width="1" />
      </svg>`;
  }
}

module.exports = {
  projectLonLat,
  renderWorldMapSvg,
  renderHeroHormuzSvg,
  renderPanelArtwork,
};
