import {
  dailyGoals,
  validTarget,
  type DailyGoals,
  type Profile,
} from './profile';

/** Metas do dia salvas: automáticas (pela conta) ou definidas pela pessoa. */
export type GoalsMode = { auto: boolean; kcal: number; proteinG: number };

/** Campos que mudam o treino: alterar um deles refaz o plano. */
const PLAN_FIELDS: (keyof Profile)[] = [
  'goal',
  'level',
  'place',
  'equipment',
  'days',
  'minutes',
  'split',
  'limits',
];

const same = (x: unknown, y: unknown) =>
  JSON.stringify(x) === JSON.stringify(y);

export function changedKeys(saved: Profile, draft: Profile): (keyof Profile)[] {
  return (Object.keys(saved) as (keyof Profile)[]).filter(
    (k) => !same(saved[k], draft[k]),
  );
}

export function changesPlan(saved: Profile, draft: Profile): boolean {
  return changedKeys(saved, draft).some((k) => PLAN_FIELDS.includes(k));
}

export function resolveGoals(p: Profile, mode: GoalsMode): DailyGoals {
  const computed = dailyGoals(p);
  if (mode.auto) return computed;
  return { kcal: mode.kcal, proteinG: mode.proteinG, waterL: computed.waterL };
}

export function sameGoals(a: GoalsMode, b: GoalsMode): boolean {
  if (a.auto !== b.auto) return false;
  return a.auto || (a.kcal === b.kcal && a.proteinG === b.proteinG);
}

export function canSave(p: Profile): boolean {
  return p.days.length > 0 && validTarget(p.goal, p.weightKg, p.targetKg);
}

/** Troca o objetivo e sugere o peso desejado como no primeiro acesso (−6 kg para perder, +4 para ganhar). */
export function withGoal(p: Profile, goal: Profile['goal']): Profile {
  if (goal === p.goal) return p;
  const delta = goal === 'perder' ? -6 : goal === 'ganhar' ? 4 : 0;
  return { ...p, goal, targetKg: Math.round((p.weightKg + delta) * 10) / 10 };
}
