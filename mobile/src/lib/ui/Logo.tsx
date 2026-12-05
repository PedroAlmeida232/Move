import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fonts, type, useTheme } from '../theme';

// O M do Move desenhado como uma linha de pulso.
export const MARK_PATH = 'M5 40 H15 L24 14 L32 36 L40 14 L49 40 H59';

export function LogoMark({
  size = 32,
  color,
  label = 'Move',
}: {
  size?: number;
  color?: string;
  /** null quando outra parte já diz o nome. */
  label?: string | null;
}) {
  const theme = useTheme();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      accessible={label !== null}
      accessibilityRole={label !== null ? 'image' : undefined}
      accessibilityLabel={label ?? undefined}
    >
      <Path
        d={MARK_PATH}
        fill="none"
        stroke={color ?? theme.ink}
        strokeWidth={6.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Símbolo + nome "move", lidos como uma imagem só. */
export function Logo({ size = 32, color }: { size?: number; color?: string }) {
  const theme = useTheme();
  const ink = color ?? theme.ink;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Move"
      testID="logo-move"
      style={styles.row}
    >
      <LogoMark size={size} color={ink} label={null} />
      <Text
        importantForAccessibility="no"
        accessibilityElementsHidden
        style={[styles.word, { color: ink }]}
      >
        move
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  word: { ...type.title, fontFamily: fonts.displayItalic, letterSpacing: -1 },
});
