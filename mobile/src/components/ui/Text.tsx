import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { createStyles, fonts, useColors, type ColorName } from '@/theme';

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'strong'
  | 'caption'
  | 'eyebrow'
  | 'metric'
  | 'metricLarge';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: ColorName;
}

/** All text in the app goes through here, so type and colour stay consistent. */
export function Text({ variant = 'body', color, style, ...rest }: TextProps) {
  const styles = useStyles();
  const colors = useColors();
  const isHeading = variant === 'display' || variant === 'title';
  return (
    <RNText
      role={isHeading ? 'heading' : undefined}
      {...rest}
      style={[styles[variant], color && { color: colors[color] }, style]}
    />
  );
}

const useStyles = createStyles((c) => ({
  display: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44, letterSpacing: -0.6, color: c.foreground },
  title: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: c.foreground },
  heading: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: c.foreground },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: c.foreground },
  strong: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: c.foreground },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.muted },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: c.muted,
  },
  metric: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
    color: c.foreground,
  },
  metricLarge: {
    fontFamily: fonts.semibold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
    color: c.foreground,
  },
}));
