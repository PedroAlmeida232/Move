import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { radius, space, type, useTheme } from '../theme';

// Ritmo: botão alto, fácil de acertar com o dedo suado no meio da série.
const BUTTON_HEIGHT = 56;

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  danger = false,
  label,
}: {
  title: string;
  /** Nome para o leitor de tela quando o texto visível é abreviado. */
  label?: string;
  onPress: () => void;
  /** inverse: branco com texto azul, sobre um bloco azul. */
  variant?: 'primary' | 'secondary' | 'text' | 'inverse';
  loading?: boolean;
  disabled?: boolean;
  /** Ação destrutiva (ex.: excluir a conta): vermelho no lugar do azul. */
  danger?: boolean;
}) {
  const theme = useTheme();
  const blocked = loading || disabled;
  const { color, backgroundColor } = {
    primary: {
      color: theme.onBlue,
      backgroundColor: danger ? theme.dangerAction : theme.action,
    },
    secondary: {
      color: danger ? theme.danger : theme.ink,
      backgroundColor: theme.fill,
    },
    text: {
      color: danger ? theme.danger : theme.blue,
      backgroundColor: undefined,
    },
    inverse: { color: theme.action, backgroundColor: theme.onBlue },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={[styles.button, { backgroundColor, opacity: blocked ? 0.5 : 1 }]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.title, { color }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: BUTTON_HEIGHT,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.headline, textAlign: 'center' },
});
