import { StyleSheet, Text, View } from 'react-native';

import { missionsPct, type Mission } from '../../domain/today';
import { labelType, numberType, space, type, useTheme } from '../../lib/theme';
import { Icon } from '../../lib/ui/Icon';
import { PulseProgress } from '../../lib/ui/PulseProgress';

/** Missões do dia em número grande, a lista ao lado e a linha de pulso embaixo. */
export function TodayHero({ missions }: { missions: Mission[] }) {
  const theme = useTheme();
  const done = missions.filter((m) => m.done).length;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[styles.big, { color: theme.ink }]}
          >
            {done}
            <Text style={{ color: theme.faint }}>/{missions.length}</Text>
          </Text>
          <Text style={[labelType, { color: theme.muted }]}>Missões</Text>
        </View>
        <View style={styles.list}>
          {missions.map((m) => (
            <View
              key={m.id}
              accessible
              accessibilityRole="checkbox"
              accessibilityLabel={m.title}
              accessibilityState={{ checked: m.done }}
              style={styles.mission}
            >
              <Icon
                name={m.done ? 'checkmark-circle' : 'ellipse-outline'}
                color={m.done ? theme.action : theme.faint}
              />
              <Text
                style={[
                  styles.missionText,
                  m.done
                    ? { color: theme.muted, textDecorationLine: 'line-through' }
                    : { color: theme.ink },
                ]}
              >
                {m.title}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <PulseProgress
        label="Missões do dia"
        value={missionsPct(missions)}
        count={Math.max(missions.length, 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  big: { ...numberType.xl },
  list: { flex: 1, gap: space.sm },
  mission: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 32,
  },
  missionText: { ...type.callout, flex: 1 },
});
