import type { ReactNode } from 'react';
import { View } from 'react-native';

import { getClass } from '@shared/classes';

import { createStyles, space } from '@/theme';

import { Card, Text } from './ui';

/**
 * One class occurrence, marked with the class's colour. The schedule, cart,
 * bookings and admin lists all use it, each adding its own actions.
 */
export function SessionCard({
  classId,
  details,
  note,
  problem,
  dimmed = false,
  children,
}: {
  classId: string;
  details: string;
  note?: string;
  /** A short warning, in red */
  problem?: string | null;
  dimmed?: boolean;
  children?: ReactNode;
}) {
  const styles = useStyles();
  const cls = getClass(classId);
  return (
    <Card style={[styles.card, dimmed && styles.dimmed]}>
      <View style={[styles.bar, { backgroundColor: cls?.color }]} />
      <View style={styles.body}>
        <Text variant="heading">{cls?.name ?? classId}</Text>
        <Text variant="caption">{details}</Text>
        {note && <Text variant="caption">{note}</Text>}
        {problem && (
          <Text variant="caption" color="danger">
            {problem}
          </Text>
        )}
      </View>
      {children && <View style={styles.actions}>{children}</View>}
    </Card>
  );
}

const useStyles = createStyles(() => ({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.md,
    overflow: 'hidden',
    paddingLeft: space.lg + 6,
  },
  dimmed: { opacity: 0.6 },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  body: { flexGrow: 1, flexShrink: 1, flexBasis: 170, gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginLeft: 'auto' },
}));
