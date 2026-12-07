import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { fonts, iconSize, radius, touchTarget, type, useTheme } from '../theme';
import { Icon } from './Icon';

/** Botão no topo das abas que abre os Ajustes: a inicial do nome ou, sem nome, a engrenagem. */
export function SettingsButton({ initial }: { initial?: string | null }) {
  const theme = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ajustes"
      hitSlop={8}
      onPress={() => router.push('/ajustes')}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.card, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      {initial ? (
        <Text style={[styles.initial, { color: theme.ink }]}>{initial}</Text>
      ) : (
        <Icon name="settings-outline" color={theme.ink} size={iconSize.md} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...type.headline, fontFamily: fonts.textSemibold },
});
