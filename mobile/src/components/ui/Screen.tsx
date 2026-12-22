import type { ReactElement, ReactNode } from 'react';
import { FlatList, Platform, RefreshControl, ScrollView, View, type FlatListProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/useLayout';
import { CONTENT_MAX, createStyles, space, useColors } from '@/theme';

import { ErrorBanner } from '../ErrorBanner';

/** Padding shared by both kinds of screen. `underHeader` is for screens with a navigation bar. */
function useScreenPadding(underHeader: boolean) {
  const insets = useSafeAreaInsets();
  const { gutter } = useLayout();
  return {
    paddingTop: underHeader ? space.lg : insets.top + space.xl,
    paddingLeft: gutter + insets.left,
    paddingRight: gutter + insets.right,
    // Room to scroll the last item clear of the floating rest timer.
    paddingBottom: insets.bottom + 120,
  };
}

const keyboard = {
  keyboardShouldPersistTaps: 'handled',
  keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : 'on-drag',
  automaticallyAdjustKeyboardInsets: true,
} as const;

/** A scrolling screen: safe areas, side padding, a readable maximum width, and the error banner. */
export function Screen({ children, underHeader = false }: { children: ReactNode; underHeader?: boolean }) {
  const styles = useStyles();
  const padding = useScreenPadding(underHeader);
  return (
    <ScrollView {...keyboard} style={styles.screen} contentContainerStyle={padding}>
      <View style={styles.content}>
        <ErrorBanner />
        {children}
      </View>
    </ScrollView>
  );
}

/** Like Screen, but only renders the rows in view. Use it for lists that keep growing. */
export function ListScreen<T>({
  header,
  onRefresh,
  ...list
}: Pick<FlatListProps<T>, 'data' | 'renderItem' | 'keyExtractor'> & {
  header: ReactElement;
  onRefresh?: () => void;
  ListEmptyComponent?: ReactElement;
}) {
  const styles = useStyles();
  const colors = useColors();
  const padding = useScreenPadding(false);
  return (
    <FlatList
      {...list}
      {...keyboard}
      style={styles.screen}
      contentContainerStyle={[styles.list, padding]}
      ListHeaderComponent={
        <View style={styles.content}>
          <ErrorBanner />
          {header}
        </View>
      }
      refreshControl={
        onRefresh && (
          <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={colors.muted} />
        )
      }
    />
  );
}

const useStyles = createStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  content: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center', gap: space.xl },
  list: { gap: space.md, width: '100%', maxWidth: CONTENT_MAX + 48, alignSelf: 'center' },
}));
