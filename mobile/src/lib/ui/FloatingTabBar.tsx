import { BlurView } from 'expo-blur';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import {
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '../motion';
import { radius, space, type, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

/** Espaço que as telas deixam embaixo para a barra flutuante não cobrir o conteúdo. */
export const FLOATING_TAB_SPACE = 120;

// Props que o expo-router passa para a barra de abas.
type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

const BAR_HEIGHT = 68;
const ITEM = 52;

const PILL_SPRING = {
  duration: 380,
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.78 },
  create: {
    type: LayoutAnimation.Types.easeOut,
    property: LayoutAnimation.Properties.opacity,
    duration: 200,
  },
};

/**
 * Barra de abas do Ritmo: uma pílula de vidro que flutua sobre o conteúdo.
 * A aba ativa vira uma pílula azul com o nome; as outras mostram só o ícone,
 * com o nome para o leitor de tela.
 */
export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  icon,
}: BottomTabBarProps & {
  icon: (route: string, focused: boolean) => IconName;
}) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, space.lg) }]}
    >
      <BlurView
        testID="barra-de-abas"
        intensity={60}
        tint={dark ? 'dark' : 'light'}
        style={[
          styles.bar,
          { backgroundColor: theme.glass, borderColor: theme.line },
        ]}
      >
        {state.routes.map(
          (route: { key: string; name: string }, index: number) => {
            const focused = state.index === index;
            const { options } = descriptors[route.key];
            const label = String(options.title ?? route.name);
            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (focused || event.defaultPrevented) return;
              // A pílula azul se estica até a aba nova com uma mola curta.
              if (reduced === false) LayoutAnimation.configureNext(PILL_SPRING);
              navigateToTab(route.key);
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                style={[
                  styles.item,
                  focused && [styles.active, { backgroundColor: theme.action }],
                ]}
              >
                <Icon
                  name={icon(route.name, focused)}
                  color={focused ? theme.onBlue : theme.muted}
                />
                {focused ? (
                  <Text style={[styles.label, { color: theme.onBlue }]}>
                    {label}
                  </Text>
                ) : null}
              </Pressable>
            );
          },
        )}
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
  },
  item: {
    minWidth: ITEM,
    height: ITEM,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg },
  label: { ...type.headline },
});
