import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  fonts,
  numberType,
  radius,
  space,
  type,
  useTheme,
} from '../../lib/theme';

export type BentoTile = {
  label: string;
  value: string;
  /** Texto pequeno ao lado do número ("dias", "kg"). */
  unit?: string;
  /** Linha de apoio embaixo. */
  detail?: string;
  /** Linha de apoio em azul (uma boa notícia, como a variação do peso). */
  highlight?: boolean;
  /** Valor em palavra (o nome do nível): fonte de título em itálico. */
  word?: boolean;
  /** Barra fina embaixo do número, em porcentagem (as calorias do dia). */
  bar?: number;
  /** Nome lido pelo leitor de tela; padrão: "rótulo: valor unidade". */
  a11y?: string;
  /** Aba aberta ao tocar no bloco. */
  href: Href;
  testID?: string;
};

/** Resumo do dia em blocos de dois em dois; cada bloco abre a aba dele. */
export function TodayBento({ tiles }: { tiles: BentoTile[] }) {
  const theme = useTheme();
  const router = useRouter();
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <Pressable
          key={t.label}
          accessibilityRole="button"
          accessibilityLabel={
            t.a11y ??
            [`${t.label}: ${t.value}`, t.unit].filter(Boolean).join(' ')
          }
          onPress={() => router.push(t.href)}
          style={({ pressed }) => [
            styles.tile,
            { backgroundColor: theme.card, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.label, { color: theme.muted }]}>{t.label}</Text>
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[t.word ? styles.word : styles.value, { color: theme.ink }]}
          >
            {t.value}
            {t.unit ? (
              <Text style={[styles.unit, { color: theme.muted }]}>
                {' '}
                {t.unit}
              </Text>
            ) : null}
          </Text>
          {t.bar !== undefined ? (
            <View style={[styles.track, { backgroundColor: theme.line }]}>
              <View
                testID="barra-calorias"
                style={[
                  styles.fill,
                  {
                    width: `${Math.min(100, Math.max(0, t.bar))}%`,
                    backgroundColor: theme.blue,
                  },
                ]}
              />
            </View>
          ) : null}
          {t.detail ? (
            <Text
              style={[
                styles.label,
                { color: t.highlight ? theme.blue : theme.muted },
              ]}
            >
              {t.detail}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.xs,
  },
  label: { ...type.caption },
  value: { ...numberType.l },
  word: { ...type.title, fontFamily: fonts.displayItalic },
  unit: { ...type.headline },
  track: {
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
    marginTop: space.xs,
  },
  fill: { height: 6 },
});
