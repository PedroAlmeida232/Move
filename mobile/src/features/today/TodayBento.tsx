import { StyleSheet, Text, View } from 'react-native';

import { numberType, radius, space, type, useTheme } from '../../lib/theme';

export type BentoTile = {
  label: string;
  value: string;
  /** Texto pequeno ao lado do número ("dias", "kg"). */
  unit?: string;
  /** Linha de apoio embaixo. */
  detail?: string;
  /** Nome lido pelo leitor de tela; padrão: "rótulo: valor unidade detalhe". */
  a11y?: string;
};

/** Resumo do dia em blocos de dois em dois. */
export function TodayBento({ tiles }: { tiles: BentoTile[] }) {
  const theme = useTheme();
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <View
          key={t.label}
          accessible
          accessibilityLabel={
            t.a11y ??
            [`${t.label}: ${t.value}`, t.unit, t.detail]
              .filter(Boolean)
              .join(' ')
          }
          style={[styles.tile, { backgroundColor: theme.card }]}
        >
          <Text style={[styles.label, { color: theme.muted }]}>{t.label}</Text>
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.value, { color: theme.ink }]}
          >
            {t.value}
            {t.unit ? (
              <Text style={[styles.unit, { color: theme.muted }]}>
                {' '}
                {t.unit}
              </Text>
            ) : null}
          </Text>
          {t.detail ? (
            <Text style={[styles.label, { color: theme.muted }]}>
              {t.detail}
            </Text>
          ) : null}
        </View>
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
  unit: { ...type.headline },
});
