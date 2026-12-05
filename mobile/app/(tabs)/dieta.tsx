import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  dayTotals,
  goalPct,
  recentMeals,
  validateMeal,
  type MealForm,
  type MealInput,
} from '../../src/domain/diet';
import { formatInt, formatNumber } from '../../src/domain/format';
import {
  getMealHistory,
  getMeals,
  postMeal,
  type DayMeals,
  type Meal,
} from '../../src/features/meal/api';
import { GoalBar } from '../../src/features/meal/GoalBar';
import { numberType, radius, space, type, useTheme } from '../../src/lib/theme';
import { todayKey } from '../../src/lib/time';
import { ErrorText, Field } from '../../src/lib/ui';
import { Button } from '../../src/lib/ui/Button';
import { Card } from '../../src/lib/ui/Card';
import { EmptyState } from '../../src/lib/ui/EmptyState';
import { ErrorState } from '../../src/lib/ui/ErrorState';
import { ListRow } from '../../src/lib/ui/ListRow';
import { percentA11y } from '../../src/lib/ui/percent';
import { Screen } from '../../src/lib/ui/Screen';
import { Sheet } from '../../src/lib/ui/Sheet';
import { Skeleton } from '../../src/lib/ui/Skeleton';
import { useResource } from '../../src/lib/useResource';

const EMPTY: MealForm = { name: '', kcal: '', protein: '', carbs: '', fat: '' };

const FIELDS: { key: keyof MealForm; label: string; numeric: boolean }[] = [
  { key: 'name', label: 'Nome', numeric: false },
  { key: 'kcal', label: 'Calorias (kcal)', numeric: true },
  { key: 'protein', label: 'Proteína (g)', numeric: true },
  { key: 'carbs', label: 'Carboidratos (g)', numeric: true },
  { key: 'fat', label: 'Gorduras (g)', numeric: true },
];

export default function Dieta() {
  const [today] = useState(todayKey);
  const day = useResource(() => getMeals(today));
  // Histórico para "Recentes" na folha. Se falhar, a folha só não mostra a seção.
  const history = useResource(async () => (await getMealHistory()).meals);
  const [open, setOpen] = useState(false);
  const recents =
    history.state.status === 'ready' ? recentMeals(history.state.data) : [];

  let content;
  if (day.state.status === 'loading') {
    content = (
      <>
        <Skeleton height={180} />
        <Skeleton height={120} />
      </>
    );
  } else if (day.state.status === 'error') {
    content = (
      <ErrorState
        message="Não foi possível carregar as refeições. Verifique sua conexão."
        onRetry={day.retry}
      />
    );
  } else {
    const data = day.state.data;
    content = (
      <>
        <Summary data={data} />
        <Button title="Adicionar refeição" onPress={() => setOpen(true)} />
        <MealList meals={data.meals} />
        <AddMealSheet
          visible={open}
          date={today}
          recents={recents}
          onClose={() => setOpen(false)}
          onSaved={(meal) => {
            day.update((d) => ({ ...d, meals: [...d.meals, meal] }));
            history.update((list) => [...list, meal]);
            setOpen(false);
          }}
        />
      </>
    );
  }

  return <Screen title="Dieta">{content}</Screen>;
}

function Summary({ data }: { data: DayMeals }) {
  const theme = useTheme();
  const totals = dayTotals(data.meals);
  const kcal = Math.round(totals.kcal);
  const left = data.goals.kcal - kcal;
  const status =
    left >= 0
      ? `Faltam ${formatInt(left)} kcal`
      : `${formatInt(-left)} kcal acima da meta`;
  // Quanto da meta de calorias veio de cada macro (4 kcal/g; gordura 9 kcal/g).
  const share = (g: number, perGram: number) =>
    Math.round(goalPct(g * perGram, data.goals.kcal));
  const parts = [
    { key: 'p', pct: share(totals.protein, 4), color: theme.action },
    { key: 'c', pct: share(totals.carbs, 4), color: theme.r2 },
    { key: 'f', pct: share(totals.fat, 9), color: theme.r3 },
  ];
  return (
    <View style={styles.summary}>
      <View style={styles.head}>
        <View>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[styles.big, { color: theme.ink }]}
          >
            {formatInt(kcal)}
          </Text>
          <Text style={[styles.kcalGoal, { color: theme.muted }]}>
            de {formatInt(data.goals.kcal)} kcal
          </Text>
        </View>
        <Text
          style={[
            styles.status,
            {
              color: left >= 0 ? theme.blue : theme.alerta,
              backgroundColor: theme.card,
            },
          ]}
        >
          {status}
        </Text>
      </View>
      <View {...percentA11y('Calorias', goalPct(totals.kcal, data.goals.kcal))}>
        <View
          accessible
          accessibilityLabel={`Calorias por macro: proteína ${parts[0].pct}%, carboidratos ${parts[1].pct}% e gorduras ${parts[2].pct}% da meta`}
          style={styles.bar}
        >
          {parts.map((p) =>
            p.pct > 0 ? (
              <View
                key={p.key}
                style={[styles.seg, { flex: p.pct, backgroundColor: p.color }]}
              />
            ) : null,
          )}
          <View
            style={[
              styles.seg,
              {
                flex: Math.max(0, 100 - parts.reduce((s2, p) => s2 + p.pct, 0)),
                backgroundColor: theme.line,
              },
            ]}
          />
        </View>
      </View>
      <Card>
        <GoalBar
          label="Proteína"
          value={totals.protein}
          goal={data.goals.protein}
          unit="g"
        />
        <GoalBar
          label="Carboidratos"
          value={totals.carbs}
          goal={data.goals.carbs}
          unit="g"
          color={theme.r2}
        />
        <GoalBar
          label="Gorduras"
          value={totals.fat}
          goal={data.goals.fat}
          unit="g"
          color={theme.r3}
        />
      </Card>
    </View>
  );
}

function MealList({ meals }: { meals: DayMeals['meals'] }) {
  const theme = useTheme();
  if (meals.length === 0) {
    return (
      <EmptyState
        icon="restaurant-outline"
        title="Nenhuma refeição ainda"
        message="Adicione o que você comeu. Cada refeição vale XP."
      />
    );
  }
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: theme.ink }]}
      >
        Refeições de hoje
      </Text>
      <Card>
        {meals.map((meal) => (
          <ListRow
            key={meal.id}
            title={meal.name}
            subtitle={`${formatNumber(meal.protein)} g de proteína`}
            value={`${Math.round(meal.kcal)} kcal`}
          />
        ))}
      </Card>
    </View>
  );
}

function AddMealSheet({
  visible,
  date,
  recents,
  onClose,
  onSaved,
}: {
  visible: boolean;
  date: string;
  recents: MealInput[];
  onClose: () => void;
  onSaved: (meal: Meal) => void;
}) {
  const theme = useTheme();
  const [form, setForm] = useState<MealForm>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof MealForm, string>>>(
    {},
  );
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);

  function close() {
    setForm(EMPTY);
    setErrors({});
    setSaveError(false);
    onClose();
  }

  async function post(meal: MealInput) {
    setSaveError(false);
    setBusy(true);
    try {
      const saved = await postMeal({ ...meal, date });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setForm(EMPTY);
      setErrors({});
      onSaved(saved);
    } catch {
      setSaveError(true);
    }
    setBusy(false);
  }

  function save() {
    const { errors: found, meal } = validateMeal(form);
    setErrors(found);
    setSaveError(false);
    if (meal) return post(meal);
  }

  return (
    <Sheet visible={visible} title="Nova refeição" onClose={close}>
      {recents.length > 0 ? (
        <View accessibilityLabel="Refeições recentes" style={styles.section}>
          <Text
            accessibilityRole="header"
            style={[styles.caption, { color: theme.muted }]}
          >
            Recentes
          </Text>
          <Card>
            {recents.map((meal) => (
              <ListRow
                key={meal.name}
                icon="refresh-outline"
                title={meal.name}
                value={`${Math.round(meal.kcal)} kcal`}
                onPress={() => {
                  if (!busy) post(meal);
                }}
              />
            ))}
          </Card>
          <Text style={[styles.caption, { color: theme.muted }]}>
            Ou digite uma nova
          </Text>
        </View>
      ) : null}
      {FIELDS.map(({ key, label, numeric }) => (
        <Field
          key={key}
          label={label}
          value={form[key]}
          error={errors[key]}
          onChangeText={(text) => setForm((f) => ({ ...f, [key]: text }))}
          keyboardType={numeric ? 'decimal-pad' : 'default'}
        />
      ))}
      {saveError ? (
        <ErrorText>
          Não foi possível salvar a refeição. Tente de novo.
        </ErrorText>
      ) : null}
      <Button title="Salvar refeição" onPress={save} loading={busy} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.md },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  big: { ...numberType.xl },
  kcalGoal: { ...type.callout },
  bar: { flexDirection: 'row', gap: 4, height: 14 },
  seg: { height: 14, borderRadius: 7 },
  status: {
    ...type.headline,
    overflow: 'hidden',
    borderRadius: radius.full,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  section: { gap: space.sm },
  sectionTitle: { ...type.title },
  caption: { ...type.caption },
});
