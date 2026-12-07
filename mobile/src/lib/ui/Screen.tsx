import { type ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { labelType, space, type, useTheme } from '../theme';
import { FLOATING_TAB_SPACE } from './FloatingTabBar';

export function Screen({
  title,
  children,
  onRefresh,
  refreshing = false,
  testID,
  headerRight,
  eyebrow,
}: {
  title: string;
  /** Linha pequena em caixa alta acima do título (a data, no Hoje). */
  eyebrow?: string;
  /** Ação à direita do título grande (por exemplo, o botão de Ajustes). */
  headerRight?: ReactNode;
  children: ReactNode;
  /** Puxar para atualizar; sem ela o gesto fica desligado. */
  onRefresh?: () => void;
  refreshing?: boolean;
  testID?: string;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      testID={testID}
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + FLOATING_TAB_SPACE,
          paddingLeft: insets.left + space.lg,
          paddingRight: insets.right + space.lg,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.muted}
          />
        ) : undefined
      }
    >
      <View style={styles.header}>
        <View style={styles.titles}>
          {eyebrow ? (
            <Text style={[labelType, { color: theme.muted }]}>{eyebrow}</Text>
          ) : null}
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.4}
            style={[styles.title, { color: theme.ink }]}
          >
            {title}
          </Text>
        </View>
        {headerRight}
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: space.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  titles: { flexShrink: 1, gap: space.xs },
  title: { ...type.largeTitle },
});
