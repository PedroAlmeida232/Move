import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { parseAmount } from '../../src/domain/diet';
import { formatNumber } from '../../src/domain/format';
import { dayLabel } from '../../src/domain/today';
import {
  sortByDate,
  validateWeight,
  weightChange,
  type WeightRange,
} from '../../src/domain/weight';
import { putWeight, type WeightRecord } from '../../src/features/weight/api';
import { useWeights } from '../../src/features/weight/useWeights';
import { WeightChart } from '../../src/features/weight/WeightChart';
import {
  fonts,
  iconSize,
  labelType,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../src/lib/theme';
import { todayKey } from '../../src/lib/time';
import { ErrorText } from '../../src/lib/ui';
import { Button } from '../../src/lib/ui/Button';
import { Card } from '../../src/lib/ui/Card';
import { EmptyState } from '../../src/lib/ui/EmptyState';
import { Icon } from '../../src/lib/ui/Icon';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { Screen } from '../../src/lib/ui/Screen';
import { Sheet } from '../../src/lib/ui/Sheet';
import { Skeleton } from '../../src/lib/ui/Skeleton';

const RANGES: { key: WeightRange; label: string; period: string }[] = [
  { key: '30d', label: '30 dias', period: 'em 30 dias' },
  { key: '90d', label: '90 dias', period: 'em 90 dias' },
  { key: 'all', label: 'Tudo', period: 'no total' },
];

export default function Peso() {
  const theme = useTheme();
  const [today] = useState(todayKey);
  const [range, setRange] = useState<WeightRange>('90d');
  const weights = useWeights(today, range);
  const [open, setOpen] = useState(false);

  function choose(next: WeightRange) {
    if (next === range) return;
    Haptics.selectionAsync();
    setRange(next);
    weights.refresh();
  }

  const segments = (
    <View style={[styles.segments, { backgroundColor: theme.fill }]}>
      {RANGES.map((r) => {
        const active = r.key === range;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="button"
            accessibilityLabel={r.label}
            accessibilityState={{ selected: active }}
            onPress={() => choose(r.key)}
            style={[styles.segment, active && { backgroundColor: theme.card }]}
          >
            <Text
              style={[
                styles.segmentLabel,
                { color: active ? theme.blue : theme.ink },
              ]}
            >
              {r.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  let content;
  if (weights.state.status === 'loading') {
    content = <Skeleton height={260} />;
  } else if (weights.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar o peso. Verifique sua conexão."
        onRetry={weights.retry}
      />
    );
  } else {
    const entries = weights.state.data;
    const last = entries[entries.length - 1];
    const change = weightChange(entries);
    const period = RANGES.find((r) => r.key === range)!.period;
    content = last ? (
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <View
            accessible
            accessibilityLabel={`Peso atual: ${formatNumber(last.kg)} kg`}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.big, { color: theme.ink }]}
            >
              {formatNumber(last.kg)}
            </Text>
          </View>
          <View style={styles.heroSide}>
            <Text style={[styles.unit, { color: theme.muted }]}>kg</Text>
            <Text
              accessibilityLabel={`Variação ${period}: ${change.text}`}
              style={[styles.change, { color: theme.blue }]}
            >
              {change.text} {period}
            </Text>
          </View>
        </View>
        {segments}
        <Card>
          <WeightChart entries={entries} />
        </Card>
        <Text
          accessibilityRole="header"
          style={[labelType, { color: theme.muted }]}
        >
          Registros
        </Text>
        <Card>
          {recent(entries).map((r) => {
            const when = r.date === today ? 'Hoje' : dayLabel(r.date);
            return (
              <View
                key={r.date}
                testID="registro"
                accessible
                accessibilityLabel={[
                  `${when}: ${formatNumber(r.kg)} kg`,
                  r.diff,
                ]
                  .filter(Boolean)
                  .join(', ')}
                style={styles.row}
              >
                <Text style={[styles.rowDate, { color: theme.ink }]}>
                  {when}
                </Text>
                <View style={styles.rowRight}>
                  {r.diff ? (
                    <Text style={[styles.rowDiff, { color: theme.blue }]}>
                      {r.diff}
                    </Text>
                  ) : null}
                  <Text style={[styles.rowKg, { color: theme.ink }]}>
                    {formatNumber(r.kg)}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      </View>
    ) : (
      <EmptyState
        icon="scale-outline"
        title="Nenhum peso registrado ainda"
        message="Registre o peso uma vez por semana, no mesmo horário, para ver a evolução."
      />
    );
  }

  return (
    <Screen
      title="Peso"
      headerRight={
        weights.state.status === 'ready' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Registrar peso"
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.add,
              { backgroundColor: theme.action, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Icon name="add" color={theme.onBlue} size={iconSize.sm} />
            <Text style={[styles.addText, { color: theme.onBlue }]}>
              Registrar
            </Text>
          </Pressable>
        ) : null
      }
    >
      {content}
      {weights.state.status === 'ready' ? (
        <>
          <WeightSheet
            visible={open}
            date={today}
            last={weights.state.data.at(-1)?.kg ?? null}
            onClose={() => setOpen(false)}
            onSaved={(saved) => {
              weights.update((list) =>
                sortByDate([
                  ...list.filter((e) => e.date !== saved.date),
                  saved,
                ]),
              );
              setOpen(false);
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}

function WeightSheet({
  visible,
  date,
  last,
  onClose,
  onSaved,
}: {
  visible: boolean;
  date: string;
  /** Último peso registrado: a folha começa nele. */
  last: number | null;
  onClose: () => void;
  onSaved: (saved: WeightRecord) => void;
}) {
  const theme = useTheme();
  const start = last === null ? '' : formatNumber(last);
  const [text, setText] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);

  function step(delta: number) {
    const current = parseAmount(text) ?? STEP_FROM;
    setText(formatNumber(Math.round((current + delta) * 10) / 10));
  }

  function close() {
    setText(start);
    setError(null);
    setSaveError(false);
    onClose();
  }

  async function save() {
    const { error: invalid, kg } = validateWeight(text);
    setError(invalid);
    setSaveError(false);
    if (kg === null) return;

    setBusy(true);
    try {
      const saved = await putWeight(date, kg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved(saved);
    } catch {
      setSaveError(true);
    }
    setBusy(false);
  }

  return (
    <Sheet visible={visible} title="Registrar peso" onClose={close}>
      <Text style={[styles.sheetDate, { color: theme.muted }]}>
        Hoje · {dayLabel(date)}
      </Text>
      <View style={styles.stepper}>
        <StepButton
          label="Diminuir 100 gramas"
          icon="remove"
          onPress={() => step(-0.1)}
        />
        <TextInput
          accessibilityLabel="Peso de hoje (kg)"
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          placeholder="80,5"
          placeholderTextColor={theme.faint}
          style={[styles.draft, { color: theme.ink }]}
        />
        <StepButton
          label="Aumentar 100 gramas"
          icon="add"
          onPress={() => step(0.1)}
        />
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Text style={[styles.hint, { color: theme.muted }]}>
        Pese-se no mesmo horário, de preferência ao acordar.
      </Text>
      {saveError ? (
        <ErrorText>Não foi possível salvar o peso. Tente de novo.</ErrorText>
      ) : null}
      <Button title="Salvar peso" onPress={save} loading={busy} />
    </Sheet>
  );
}

/** Sem peso anterior, o + e o − partem daqui. */
const STEP_FROM = 70;

function StepButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'add' | 'remove';
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        { backgroundColor: theme.line, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} color={theme.ink} />
    </Pressable>
  );
}

/** Os três registros mais recentes, do mais novo, com a diferença para o anterior. */
function recent(entries: WeightRecord[]) {
  return entries
    .map((e, i) => ({
      date: e.date,
      kg: e.kg,
      diff: i > 0 ? weightChange([entries[i - 1], e]).text : null,
    }))
    .slice(-3)
    .reverse();
}

const styles = StyleSheet.create({
  hero: { gap: space.lg },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  heroSide: { flex: 1, gap: space.xs, paddingBottom: space.sm },
  big: { ...numberType.xl },
  unit: { ...type.title },
  change: { ...type.callout, fontFamily: fonts.textSemibold },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: touchTarget,
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
  },
  addText: { ...type.callout, fontFamily: fonts.textSemibold },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: touchTarget,
  },
  rowDate: { ...type.body },
  rowRight: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  rowDiff: { ...type.caption },
  rowKg: { ...numberType.m },
  sheetDate: { ...type.callout },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  stepButton: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draft: { ...numberType.l, flex: 1, minWidth: 0, textAlign: 'center' },
  hint: { ...type.callout, textAlign: 'center' },
  segments: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: space.xs,
    gap: space.xs,
  },
  segment: {
    flex: 1,
    minHeight: touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: { ...type.callout },
});
