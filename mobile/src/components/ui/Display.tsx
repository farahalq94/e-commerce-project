import type { ReactNode } from 'react';
import { View } from 'react-native';

import { createStyles, fonts, radius, space } from '@/theme';

import { Card } from './Card';
import { Row } from './Layout';
import { Text } from './Text';

/** Page title block: small label, serif headline, short description, optional actions. */
export function PageHeader({
  eyebrow,
  title,
  emphasis,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  /** A last word or two of the title, set in italics */
  emphasis?: string;
  description?: string;
  children?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <Text variant="eyebrow" color="accent">
        {eyebrow}
      </Text>
      <Text variant="display">
        {title}
        {emphasis && <Text variant="display" role="none" style={styles.italic}>{` ${emphasis}`}</Text>}
      </Text>
      {description && <Text color="muted">{description}</Text>}
      {children && <Row style={styles.actions}>{children}</Row>}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <Card tone="dashed" style={styles.empty}>
      <Text variant="display" style={styles.emptyTitle}>
        {title}
      </Text>
      <Text color="muted" style={styles.center}>
        {message}
      </Text>
      {children && <View style={styles.emptyAction}>{children}</View>}
    </Card>
  );
}

/** A number with a small label above it. */
export function StatTile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <Card style={{ gap: space.sm }}>
      <Text variant="eyebrow" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="metricLarge" numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit && <Text variant="caption">{` ${unit}`}</Text>}
      </Text>
    </Card>
  );
}

/** A quiet message: something went wrong, or something worth knowing. */
export function Notice({ tone = 'info', children }: { tone?: 'info' | 'danger'; children: ReactNode }) {
  const styles = useStyles();
  const danger = tone === 'danger';
  return (
    <View role={danger ? 'alert' : undefined} style={[styles.notice, danger && styles.danger]}>
      <Text variant="caption" color={danger ? 'danger' : 'muted'}>
        {children}
      </Text>
    </View>
  );
}

export function Skeleton() {
  const styles = useStyles();
  return (
    <View aria-busy aria-label="Loading" style={styles.skeleton}>
      <View style={[styles.bone, styles.boneTitle]} />
      <View style={styles.bone} />
      <View style={styles.bone} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  header: { gap: space.sm },
  italic: { fontFamily: fonts.displayItalic },
  actions: { marginTop: space.sm },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: 40 },
  emptyTitle: { fontSize: 28, lineHeight: 34, textAlign: 'center' },
  emptyAction: { marginTop: space.md },
  center: { textAlign: 'center' },
  notice: { borderRadius: radius.md, backgroundColor: c.surface2, paddingHorizontal: 14, paddingVertical: 10 },
  danger: { backgroundColor: c.dangerSoft },
  skeleton: { gap: space.md },
  bone: { height: 110, borderRadius: radius.lg, backgroundColor: c.surface2 },
  boneTitle: { height: 30, width: 190 },
}));
