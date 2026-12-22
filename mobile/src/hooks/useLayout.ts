import { useWindowDimensions } from 'react-native';

import { WIDE } from '@/theme';

/** The one place that decides how screens adapt to phones, tablets and the web. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE;
  return { isWide, gutter: isWide ? 24 : 16 };
}
