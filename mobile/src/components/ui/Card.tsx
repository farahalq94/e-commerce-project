import { View, type ViewProps } from 'react-native';

import { createStyles, radius, space } from '@/theme';

type Tone = 'default' | 'spotlight' | 'dashed';

/** The app's surfaces: plain, the inverted "spotlight" panel, and the airy dashed one. */
export function Card({ tone = 'default', style, ...rest }: ViewProps & { tone?: Tone }) {
  const styles = useStyles();
  return <View {...rest} style={[styles.base, styles[tone], style]} />;
}

const useStyles = createStyles((c) => ({
  base: { borderRadius: radius.lg, borderWidth: 1, padding: space.lg },
  default: { backgroundColor: c.surface, borderColor: c.line },
  spotlight: { backgroundColor: c.spotlight, borderColor: c.line, borderRadius: radius.xl, padding: space.xl },
  dashed: { borderColor: c.line, borderStyle: 'dashed' },
}));
