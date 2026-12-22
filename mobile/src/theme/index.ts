import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

import { palettes, type Colors } from './tokens';

export * from './tokens';

export function useIsDark() {
  return useColorScheme() === 'dark';
}

export function useColors(): Colors {
  return useIsDark() ? palettes.dark : palettes.light;
}

/**
 * Makes a hook returning styles for the current theme. Each theme's sheet is
 * built once, so every instance of a component shares it.
 */
export function createStyles<T extends Record<string, ViewStyle | TextStyle>>(make: (c: Colors) => T) {
  let light: T | undefined;
  let dark: T | undefined;
  return function useStyles(): T {
    return useIsDark()
      ? (dark ??= StyleSheet.create(make(palettes.dark)))
      : (light ??= StyleSheet.create(make(palettes.light)));
  };
}
