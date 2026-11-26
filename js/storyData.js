/**
 * Canonical story metadata, bilingual poetry, and palette tokens
 * for "SEN 線 — The Red Thread of Dawn".
 */

export const STYLE_MODES = ['sumi', 'wireframe', 'kintsugi'];

export const STYLE_LABELS = {
  sumi: 'Sumi Ink',
  wireframe: 'Blueprint',
  kintsugi: 'Kintsugi Gold',
};

export const CHAPTERS = [
  {
    id: 'seijaku',
    numeral: '一',
    roman: 'I',
    kanji: '静寂',
    hanko: '始',
    romaji: 'SEIJAKU',
    title: 'The First Stroke of Dawn',
    lines: [
      'Before sound, before daybreak, luminous ink awakens the emerald dawn.',
      'From one glowing horizon, Mount Fuji inhales the mist and rises in starlight.',
      'An amber-and-gold sun lingers—the first syllable of a waking world.',
    ],
    hint: 'Drag to orbit Mount Fuji in 3D · WASD to fly · Scroll to dolly',
    palette: {
      bgTop: '#051618',
      bgBottom: '#0E2C2E',
      ink: '#EEF9F5',
      inkSoft: 'rgba(238,249,245,0.24)',
      accent: '#3EE6C4',
      secondary: '#FF8C52',
      isDark: true,
    },
  },
  {
    id: 'en',
    numeral: '二',
    roman: 'II',
    kanji: '縁',
    hanko: '縁',
    romaji: 'EN',
    title: 'Through a Thousand Gates',
    lines: [
      'Step beneath the first vermilion lintel and the mountain folds into twilight.',
      'A thousand torii echo inward, parting tall bamboo like whispered vows.',
      'Follow the unseen red thread—what is meant to meet will bend the forest.',
    ],
    hint: 'Drag to look through the 3D torii · WASD to fly · Scroll to dolly',
    palette: {
      bgTop: '#101826',
      bgBottom: '#1D293D',
      ink: '#ECE6D8',
      inkSoft: 'rgba(236,230,216,0.26)',
      accent: '#E84C38',
      secondary: '#7FA1B8',
      isDark: true,
    },
  },
  {
    id: 'amaoto',
    numeral: '三',
    roman: 'III',
    kanji: '雨音',
    hanko: '雨',
    romaji: 'AMAOTO',
    title: 'Silver Rain in Kyoto',
    lines: [
      'Night rain strings silver koto wires from cedar eaves to dark stone.',
      'Warm paper lanterns sway while twin koi answer each falling drop in concentric ink.',
      'Every ripple remembers the sky it broke open.',
    ],
    hint: 'Drag to explore Kyoto rain in 3D · WASD to fly · Scroll to dolly',
    palette: {
      bgTop: '#0B121C',
      bgBottom: '#172334',
      ink: '#E6E2D8',
      inkSoft: 'rgba(230,226,216,0.24)',
      accent: '#F0B65E',
      secondary: '#E0523D',
      isDark: true,
    },
  },
  {
    id: 'tsuru',
    numeral: '四',
    roman: 'IV',
    kanji: '鶴',
    hanko: '風',
    romaji: 'TSURU',
    title: 'Wings Folded from Wind',
    lines: [
      'Crease by patient crease, thin paper learns the grammar of flight.',
      'Origami cranes lift above Hirosaki’s castle keep and crimson drum bridge, braiding the night air with sakura.',
      'Nothing fragile is ever lost when the wind carries its geometry.',
    ],
    hint: 'Drag to soar with the 3D cranes · WASD to fly · Scroll to dolly',
    palette: {
      bgTop: '#0A0B1B',
      bgBottom: '#1C142E',
      ink: '#F7F3EB',
      inkSoft: 'rgba(247,243,235,0.24)',
      accent: '#FF6B9D',
      secondary: '#FF5447',
      isDark: true,
    },
  },
  {
    id: 'kintsugi',
    numeral: '五',
    roman: 'V',
    kanji: '金継ぎ',
    hanko: '光',
    romaji: 'KINTSUGI',
    title: 'Mended in Rising Gold',
    lines: [
      'Above the sleeping towers and silver bullet trains, midnight fractures like glazed clay.',
      'Molten gold traces every seam, turning each fault line into a constellation.',
      'All five journeys gather at the horizon—one unbroken line returning to dawn.',
    ],
    hint: 'Drag to orbit 3D Tokyo & gold sky · WASD to fly · Scroll to dolly',
    palette: {
      bgTop: '#090B11',
      bgBottom: '#151926',
      ink: '#E9E2D0',
      inkSoft: 'rgba(233,226,208,0.22)',
      accent: '#E8BC52',
      secondary: '#DF4B38',
      isDark: true,
    },
  },
];
