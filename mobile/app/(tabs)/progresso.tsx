import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatInt, shortDate } from '../../src/domain/format';
import { dayKey } from '../../src/domain/streak';
import { ACHIEVEMENTS } from '../../src/features/progress/achievements';
import {
  progressOf,
  useProgress,
  type ProgressData,
} from '../../src/features/progress/useProgress';
import {
  fonts,
  labelType,
  numberType,
  radius,
  space,
  type,
  useTheme,
} from '../../src/lib/theme';
import { deviceTimeZone, todayKey } from '../../src/lib/time';
import { Card } from '../../src/lib/ui/Card';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { Icon } from '../../src/lib/ui/Icon';
import { PulseProgress } from '../../src/lib/ui/PulseProgress';
import { Screen } from '../../src/lib/ui/Screen';
import { SettingsButton } from '../../src/lib/ui/SettingsButton';
import { Skeleton } from '../../src/lib/ui/Skeleton';
import { StatTile } from '../../src/lib/ui/StatTile';

const days = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

export default function Progresso() {
  const [today] = useState(todayKey);
  const progress = useProgress();
  const { refresh } = progress;

  // Ao voltar para a aba, busca de novo (ex.: conquista desbloqueada no treino de hoje).
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refresh();
    }, [refresh]),
  );

  let content;
  if (progress.state.status === 'loading') {
    content = (
      <>
        <Skeleton height={160} />
        <Skeleton height={96} />
      </>
    );
  } else if (progress.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar o progresso. Verifique sua conexão."
        onRetry={progress.retry}
      />
    );
  } else {
    content = <Content data={progress.state.data} today={today} />;
  }

  return (
    <Screen title="Progresso" headerRight={<SettingsButton />}>
      {content}
    </Screen>
  );
}

function Content({ data, today }: { data: ProgressData; today: string }) {
  const theme = useTheme();
  const { xp, level, streak, bestStreak, workouts } = progressOf(data, today);
  const unlocked = new Map(
    data.achievements.map((a) => [a.code, a.unlockedAt]),
  );
  const zone = deviceTimeZone();

  return (
    <>
      <View style={styles.level}>
        <View style={styles.levelHead}>
          <View>
            <Text style={[labelType, { color: theme.blue }]}>
              Nível {level.index + 1}
            </Text>
            <Text
              accessibilityRole="header"
              style={[styles.levelName, { color: theme.ink }]}
            >
              {level.name}
            </Text>
          </View>
          <Text style={[styles.xp, { color: theme.blue }]}>
            {formatInt(xp)} XP
          </Text>
        </View>
        <PulseProgress label="Progresso do nível" value={level.pct} />
        <Text style={[styles.callout, { color: theme.muted }]}>
          {level.next
            ? `Faltam ${formatInt(level.xpToNext)} XP para ${level.next.name}`
            : 'Nível máximo'}
        </Text>
      </View>

      <Card>
        <View style={styles.stats}>
          <StatTile label="Sequência atual" value={days(streak)} />
          <StatTile label="Recorde" value={days(bestStreak)} />
          <StatTile label="Treinos completos" value={String(workouts)} />
        </View>
      </Card>

      <Text
        accessibilityRole="header"
        style={[styles.section, { color: theme.ink }]}
      >
        Conquistas {unlocked.size}/{ACHIEVEMENTS.length}
      </Text>
      <View style={styles.grid}>
        {ACHIEVEMENTS.map((a) => {
          const at = unlocked.get(a.code);
          const status = at
            ? `Desbloqueada em ${shortDate(dayKey(new Date(at), zone))}`
            : 'Bloqueada';
          const label = at
            ? `${a.name}. ${status}. ${a.description}`
            : `${a.name}. Bloqueada. Para desbloquear: ${a.description}`;
          return (
            <View
              key={a.code}
              accessible
              accessibilityLabel={label}
              accessibilityState={{ disabled: !at }}
              style={[
                styles.tile,
                { backgroundColor: at ? theme.tint : theme.fill },
              ]}
            >
              <Icon
                name={at ? 'trophy' : 'lock-closed'}
                color={at ? theme.blue : theme.muted}
              />
              <Text
                style={[
                  styles.tileName,
                  { color: at ? theme.ink : theme.muted },
                ]}
              >
                {a.name}
              </Text>
              <Text
                style={[
                  styles.caption,
                  { color: at ? theme.blue : theme.muted },
                ]}
              >
                {at ? status : a.description}
              </Text>
            </View>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  level: { gap: space.sm },
  levelHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  levelName: { ...numberType.l, fontFamily: fonts.displayItalic },
  xp: { ...type.title },
  callout: { ...type.callout },
  stats: { flexDirection: 'row', gap: space.md },
  section: { ...type.title },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.xs,
  },
  tileName: { ...type.headline },
  caption: { ...type.caption },
});
