/** Design tokens. Colours match the website's src/app/globals.css; change both together. */

const light = {
  background: '#f5f6f8',
  foreground: '#111418',
  surface: '#ffffff',
  surface2: '#eef0f3',
  line: '#e1e4e9',
  muted: '#5d6877',
  accent: '#15803d',
  accentFg: '#ffffff',
  accentSoft: '#e8f2ec',
  danger: '#dc2626',
  dangerSoft: '#fceaea',
  /** The inverted panel: dark in light mode, raised in dark mode */
  spotlight: '#111418',
  spotlightFg: '#f5f6f8',
  spotlightAccent: '#22c55e',
};

export type Colors = typeof light;
export type ColorName = keyof Colors;

const dark: Colors = {
  background: '#0b0d10',
  foreground: '#eef1f4',
  surface: '#14171c',
  surface2: '#1c2027',
  line: '#262b33',
  muted: '#94a0ae',
  accent: '#22c55e',
  accentFg: '#052e14',
  accentSoft: '#152822',
  danger: '#f87171',
  dangerSoft: '#2b2025',
  spotlight: '#14171c',
  spotlightFg: '#eef1f4',
  spotlightAccent: '#22c55e',
};

export const palettes = { light, dark };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 20, xl: 28, full: 999 } as const;

/** Names registered with useFonts in the root layout. */
export const fonts = {
  regular: 'Geist-Regular',
  medium: 'Geist-Medium',
  semibold: 'Geist-SemiBold',
  display: 'InstrumentSerif-Regular',
  displayItalic: 'InstrumentSerif-Italic',
} as const;

/** Screens at least this wide get the side navigation and multi-column layouts. */
export const WIDE = 768;
export const CONTENT_MAX = 896;
