// The title, controls and playfield share one high-contrast ink and a mode accent.
export const COLOR_SCHEME = {
  name: '寻数',
  id: 'find-100',
  background: '#F4F5FA',
  backgroundEnd: '#EAEEFB',
  primary: '#354DFF',
  secondary: '#D5FB62',
  accent: '#10B981',
  pink: '#FFADC6',
  gold: '#FFD550',
  danger: '#E53753',
  text: '#12152A',
  textSecondary: '#60667C',
  textLight: '#FFFFFF',
  border: '#DFE2ED',
  board: '#E1E5F2',
  borderActive: '#354DFF',
  borderSubtle: '#EBEDF4',
  shadow: 'rgba(29, 36, 74, 0.06)',
  cardBg: '#FFFFFF',
  cardBgSolid: '#FFFFFF',
  buttonPrimary: '#354DFF',
  buttonPrimaryEnd: '#354DFF',
  buttonSecondary: '#E9EDFF',
  buttonSuccess: '#10B981',
  buttonDanger: '#E53753',
  numberColors: ['#233AC9', '#342578', '#126467', '#233AC9', '#1B2451', '#342578'],
  numberFaces: ['#FFFFFF', '#F7F7FF', '#F5FFFD', '#F4F6FF', '#FFFFFF', '#FFFFFF'],
  numberEdges: ['#FFFFFF', '#F7F7FF', '#F5FFFD', '#F4F6FF', '#FFFFFF', '#FFFFFF'],
  polygonColors: [
    'rgba(59, 130, 246, 0.06)', 'rgba(251, 191, 36, 0.06)',
    'rgba(20, 184, 166, 0.06)', 'rgba(239, 68, 68, 0.06)',
    'rgba(139, 92, 246, 0.06)', 'rgba(249, 115, 22, 0.06)',
    'rgba(59, 130, 246, 0.06)', 'rgba(251, 191, 36, 0.06)',
    'rgba(20, 184, 166, 0.06)', 'rgba(239, 68, 68, 0.06)',
    'rgba(139, 92, 246, 0.06)', 'rgba(249, 115, 22, 0.06)',
    'rgba(59, 130, 246, 0.06)', 'rgba(251, 191, 36, 0.06)',
    'rgba(20, 184, 166, 0.06)'
  ],
  gradientStart: '#354DFF',
  gradientEnd: '#354DFF',
  glowPrimary: 'rgba(53, 77, 255, 0.20)',
  glowAccent: 'rgba(16, 185, 129, 0.20)',
  glassBg: '#FFFFFF',
  glassBorder: '#E6E8F1'
};

export function getColorScheme() {
  return COLOR_SCHEME;
}

export const COLORS = {
  get NUMBER_COLORS() {
    return COLOR_SCHEME.numberColors;
  },

  get STATE_COLORS() {
    return {
      default: COLOR_SCHEME.cardBg,
      clicked: COLOR_SCHEME.buttonSuccess,
      highlighted: COLOR_SCHEME.accent,
      error: COLOR_SCHEME.danger,
      border: COLOR_SCHEME.border,
      textClicked: COLOR_SCHEME.textLight,
      textDefault: COLOR_SCHEME.text
    };
  },

  get POLYGON_COLORS() {
    return COLOR_SCHEME.polygonColors;
  },

  get SCHEME() {
    return COLOR_SCHEME;
  }
};

export const BRUTALISM_STYLES = {
  borderWidth: 0,
  shadowOffset: 0,
  borderRadius: 18,
  fontSize: {
    title: 48,
    subtitle: 24,
    button: 20,
    body: 16
  },
  fontWeight: {
    title: '800',
    subtitle: '700',
    button: '600',
    body: '400'
  }
};

export const MEMORY_COVER = {
  cell: '#E1DBFF',
  edge: '#FFFFFF',
  ink: '#633BD7',
  clicked: COLOR_SCHEME.buttonSuccess
};

export const MEMORY_TARGET = {
  cell: '#D5FB62',
  edge: '#D5FB62',
  clicked: COLOR_SCHEME.buttonSuccess
};
