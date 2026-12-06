type AccentKey = 'vermilion' | 'prussian' | 'aegean' | 'ochre' | 'plum';

const PALETTE = {
  paper: '#FAF6EE',
  paperDeep: '#EFE8DA',
  land: '#F3EAD8',
  ocean: '#E8EEF4',
  coast: '#7A8B9E',
  prussian: '#112A4A',
  ink: '#1E293B',
  muted: '#4A5568',
  vermilion: '#C83E2B',
  aegean: '#186A78',
  ochre: '#B87314',
  goldLight: '#F2C15A',
  plum: '#5A3D6E',
  rule: '#D6CCB8',
  white: '#FFFFFF',
} as const;

const ACCENT_HEX: Record<AccentKey, string> = {
  vermilion: PALETTE.vermilion,
  prussian: PALETTE.prussian,
  aegean: PALETTE.aegean,
  ochre: PALETTE.ochre,
  plum: PALETTE.plum,
};

interface MapPin {
  id: number;
  label: string;
  lon: number;
  lat: number;
  accent: AccentKey;
  dx?: number;
  dy?: number;
}

interface FlashCallout {
  id: number;
  region: string;
  headline: string;
  summary: string;
  accent: AccentKey;
}

interface StoryPanel {
  id: number;
  region: string;
  headline: string;
  caption: string;
  accent: AccentKey;
  artworkId:
    | 'trading-23-5'
    | 'guiana-remains'
    | 'gambia-marbles'
    | 'el-nino-heat'
    | 'scs-health'
    | 'f1-paris';
}

interface KeyFigure {
  value: string;
  label: string;
  accent: string;
}

interface PosterContent {
  mastheadTitle: string;
  dateLabel: string;
  subBar: string;
  lead: {
    id: number;
    badge: string;
    headline: string;
    summary: string;
  };
  mapPins: MapPin[];
  flashCallouts: FlashCallout[];
  panels: StoryPanel[];
  keyFigures: KeyFigure[];
  colophon: string;
}

const POSTER_DATA: PosterContent = {
  mastheadTitle: 'SUNDAY WORLD DISPATCH',
  dateLabel: '6 DECEMBER 2026',
  subBar: 'WORLD NEWS IN PICTURES & DISPATCHES  ·  ALL SIX CONTINENTS  ·  SUNDAY EDITION',
  lead: {
    id: 1,
    badge: 'MIDDLE EAST · LEAD',
    headline: '5 Tankers Ablaze in Hormuz; Doha Forum Warns of Energy Shock',
    summary:
      'IRGC reports 5 tankers struck & ablaze in Hormuz; at Qatar’s 24th Doha Forum, UN chief Guterres, Egypt & Iraq warn of trade perils as Pakistan invites US–Iran talks.',
  },
  mapPins: [
    { id: 1, label: 'Hormuz / Doha', lon: 55.0, lat: 25.0, accent: 'vermilion', dx: -3, dy: 8 },
    { id: 2, label: 'Israel', lon: 35.0, lat: 32.0, accent: 'prussian', dx: -5, dy: -3 },
    { id: 3, label: 'Eastern DR Congo', lon: 29.1, lat: -3.4, accent: 'vermilion', dx: 0, dy: 2 },
    { id: 4, label: 'Balochistan, Pakistan', lon: 65.0, lat: 28.0, accent: 'prussian', dx: 10, dy: -8 },
    { id: 5, label: 'New York / US', lon: -74.0, lat: 40.7, accent: 'ochre' },
    { id: 6, label: 'French Guiana', lon: -53.0, lat: 4.5, accent: 'plum' },
    { id: 7, label: 'The Gambia', lon: -16.5, lat: 13.4, accent: 'aegean' },
    { id: 8, label: 'Equatorial Pacific El Niño', lon: -124.0, lat: -1.5, accent: 'vermilion' },
    { id: 9, label: 'South China Sea / Pacific', lon: 118.0, lat: 14.5, accent: 'prussian' },
    { id: 10, label: 'Paris / Abu Dhabi', lon: 2.3, lat: 48.8, accent: 'ochre', dx: -3, dy: -2 },
  ],
  flashCallouts: [
    {
      id: 2,
      region: 'ISRAEL · POLITICS',
      headline: 'Eisenkot Coalition Mandate Expires',
      summary: '28-day deadline to form 61-seat bloc & unseat Netanyahu hits Dec 6 midnight.',
      accent: 'prussian',
    },
    {
      id: 3,
      region: 'DR CONGO · CONFLICT',
      headline: 'Powers Condemn FRN Advance on Uvira',
      summary: 'US, EU, UK & France urge ceasefire amid eastern offensive & Ebola crisis.',
      accent: 'vermilion',
    },
    {
      id: 4,
      region: 'PAKISTAN · SECURITY',
      headline: 'Reko Diq Mine Siege Ends; 8 Killed',
      summary: 'BLF attack kills 3 foreigners & 5 locals; Barrick halts copper-gold mine.',
      accent: 'prussian',
    },
  ],
  panels: [
    {
      id: 5,
      region: 'AMERICAS · FINANCE',
      headline: '23/5 U.S. Stock Trading Debuts',
      caption:
        'Nasdaq & NYSE Arca begin rolling out 23-hour weekday equity trading for global liquidity.',
      accent: 'ochre',
      artworkId: 'trading-23-5',
    },
    {
      id: 6,
      region: 'SOUTH AMERICA · HISTORY',
      headline: '1892 Remains Buried in Guiana',
      caption:
        'Six Indigenous ancestors displayed in a Paris “human zoo” are laid to rest after 134 years.',
      accent: 'plum',
      artworkId: 'guiana-remains',
    },
    {
      id: 7,
      region: 'WEST AFRICA · ELECTIONS',
      headline: 'Gambia Tallies Marble Votes',
      caption:
        'Electoral commission counts ballots Sunday testing Pres. Barrow’s 3rd-term bid vs Darboe.',
      accent: 'aegean',
      artworkId: 'gambia-marbles',
    },
    {
      id: 8,
      region: 'GLOBAL CLIMATE · WEATHER',
      headline: 'Peak El Niño: Floods & 34°C Heat',
      caption:
        'WMO warns historic El Niño peaks; floods hit Ecuador, Peru & Indonesia as Taipei hits 34°C.',
      accent: 'vermilion',
      artworkId: 'el-nino-heat',
    },
    {
      id: 9,
      region: 'ASIA-PACIFIC · MARITIME & HEALTH',
      headline: 'Sea Clash & Pacific Health Row',
      caption:
        'US condemns China water-cannon hit on Philippine ship; WHO faults Nauru’s Fiji HIV checks.',
      accent: 'prussian',
      artworkId: 'scs-health',
    },
    {
      id: 10,
      region: 'GLOBAL SPORT · FINALE',
      headline: 'F1 Finale in Abu Dhabi; Paris Worlds',
      caption:
        'Red Bull’s Isack Hadjar starts maiden pole in Constructors P3 fight; Breaking Worlds wrap.',
      accent: 'ochre',
      artworkId: 'f1-paris',
    },
  ],
  keyFigures: [
    {
      value: '5 TANKERS',
      label: 'Reported ablaze in Strait of Hormuz',
      accent: '#F59E84',
    },
    {
      value: '23h / 5d',
      label: 'Nasdaq & NYSE Arca trading shift',
      accent: '#F2C15A',
    },
    {
      value: '134 YRS',
      label: 'Return of 1892 Guiana ancestors',
      accent: '#E9D5FF',
    },
    {
      value: '8 KILLED',
      label: 'Reko Diq copper-gold mine siege',
      accent: '#9BD5DE',
    },
  ],
  colophon:
    'EUROPE: EU wind sector presses Brussels on CBAM tax; UK–US clash over BBC streaming levy  ·  OCEANIA: Australia marks solemn Bondi Beach vigil  ·  6 DEC 2026',
};

module.exports = {
  PALETTE,
  ACCENT_HEX,
  POSTER_DATA,
};
