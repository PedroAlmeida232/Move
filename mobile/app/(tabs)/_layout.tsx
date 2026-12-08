import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';

import { tabScreenOptions, useReducedMotion } from '../../src/lib/motion';
import { FloatingTabBar } from '../../src/lib/ui/FloatingTabBar';
import { type IconName } from '../../src/lib/ui/Icon';

// Ícone preenchido na aba ativa; a versão "-outline" nas outras.
export const TAB_ICONS = {
  index: 'today',
  plano: 'barbell',
  dieta: 'restaurant',
  peso: 'scale',
  progresso: 'trophy',
} as const satisfies Record<string, IconName>;

export function tabIcon(route: string, focused: boolean): IconName {
  const base = TAB_ICONS[route as keyof typeof TAB_ICONS];
  return (focused ? base : `${base}-outline`) as IconName;
}

const ABAS = [
  { name: 'index', title: 'Hoje' },
  { name: 'plano', title: 'Plano' },
  { name: 'dieta', title: 'Dieta' },
  { name: 'peso', title: 'Peso' },
  { name: 'progresso', title: 'Progresso' },
] as const;

export default function TabsLayout() {
  const reduced = useReducedMotion();
  return (
    <Tabs
      screenListeners={{
        tabPress: () => {
          Haptics.selectionAsync();
        },
      }}
      tabBar={(props) => <FloatingTabBar {...props} icon={tabIcon} />}
      screenOptions={{ headerShown: false, ...tabScreenOptions(reduced) }}
    >
      {ABAS.map((aba) => (
        <Tabs.Screen
          key={aba.name}
          name={aba.name}
          options={{ title: aba.title, tabBarAccessibilityLabel: aba.title }}
        />
      ))}
    </Tabs>
  );
}
