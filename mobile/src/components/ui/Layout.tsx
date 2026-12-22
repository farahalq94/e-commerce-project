import { Children, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { useLayout } from '@/hooks/useLayout';
import { createStyles, space } from '@/theme';

/** Children side by side, wrapping onto new lines when they run out of room. */
export function Row({ style, ...rest }: ViewProps) {
  const styles = useStyles();
  return <View {...rest} style={[styles.row, style]} />;
}

/** Equal-width cells: `columns` across on phones, `wideColumns` on tablets and the web. */
export function Grid({
  columns = 1,
  wideColumns,
  children,
}: {
  columns?: number;
  wideColumns: number;
  children: ReactNode;
}) {
  const styles = useStyles();
  const { isWide } = useLayout();
  const n = isWide ? wideColumns : columns;
  const cells = Children.toArray(children);
  const rows = Array.from({ length: Math.ceil(cells.length / n) }, (_, i) => cells.slice(i * n, i * n + n));
  return (
    <View style={styles.grid}>
      {rows.map((row, i) => (
        <View key={i} style={styles.gridRow}>
          {Array.from({ length: n }, (_, j) => (
            <View key={j} style={styles.cell}>
              {row[j]}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Two panes on wide screens, stacked on phones. */
export function Split({ main, side }: { main: ReactNode; side: ReactNode }) {
  const styles = useStyles();
  const { isWide } = useLayout();
  return (
    <View style={isWide ? styles.split : styles.stack}>
      <View style={isWide && styles.main}>{main}</View>
      <View style={isWide && styles.side}>{side}</View>
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  grid: { gap: space.md },
  gridRow: { flexDirection: 'row', gap: space.md },
  cell: { flex: 1, minWidth: 0 },
  split: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xl },
  stack: { gap: space.xl },
  main: { flex: 3, minWidth: 0 },
  side: { flex: 2, minWidth: 0 },
}));
