import { buildPlan } from '../../domain/plan-builder';
import {
  dailyGoals,
  goalLabel,
  type DailyGoals,
  type Profile,
} from '../../domain/profile';
import { resolveGoals, type GoalsMode } from '../../domain/profile-edit';
import { apiFetch } from '../../lib/api';
import { getWeights, putWeight } from '../weight/api';

export type OnboardingStatus = 'pendente' | 'feito';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function put(path: string, body: unknown, what: string) {
  const resposta = await apiFetch(path, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
  if (!resposta.ok)
    throw new Error(`Falha ao salvar ${what} (${resposta.status})`);
}

/**
 * `GET /api/v1/me/profile` sempre responde 200; `onboardedAt` nulo quer dizer
 * que a pessoa ainda não concluiu nem pulou o primeiro acesso. Um 404 é uma API
 * que ainda não tem o perfil: aí ninguém fica preso no primeiro acesso.
 */
export async function getOnboardingStatus(): Promise<OnboardingStatus> {
  const resposta = await apiFetch('/api/v1/me/profile');
  if (resposta.status === 404) return 'feito';
  if (!resposta.ok)
    throw new Error(`Falha ao carregar o perfil (${resposta.status})`);
  const body: { onboardedAt: string | null } = await resposta.json();
  return body.onboardedAt ? 'feito' : 'pendente';
}

export function skipOnboarding(): Promise<void> {
  return put('/api/v1/me/profile', { onboarding: 'pulado' }, 'o perfil');
}

function putPlan(p: Profile) {
  const days = buildPlan(p).map((d) => ({
    ...d,
    exercises: d.exercises.map((e) => ({ ...e, side: null, note: null })),
  }));
  return put(
    '/api/v1/plan',
    { profile: { name: null, goal: goalLabel(p.goal) }, days },
    'o plano',
  );
}

function putGoals(goals: DailyGoals) {
  return put(
    '/api/v1/meals/goals',
    { kcal: goals.kcal, proteinG: goals.proteinG },
    'as metas',
  );
}

function putProfile(p: Profile, goals: DailyGoals, auto: boolean) {
  return put(
    '/api/v1/me/profile',
    {
      onboarding: 'concluido',
      goal: p.goal,
      sex: p.sex,
      age: p.age,
      heightCm: p.heightCm,
      targetKg: p.targetKg,
      pace: p.pace,
      activity: p.activity,
      level: p.level,
      place: p.place,
      equipment: p.equipment,
      trainingDays: p.days,
      minutes: p.minutes,
      split: p.split,
      limits: p.limits,
      goals: { auto, ...goals },
    },
    'o perfil',
  );
}

/**
 * Grava o plano montado, as metas do dia, o peso de hoje e, por último, o perfil
 * com o primeiro acesso concluído: se algo falhar antes, a pessoa ainda verá o
 * primeiro acesso na próxima vez.
 */
export async function saveOnboarding(p: Profile, today: string): Promise<void> {
  const goals = dailyGoals(p);
  await putPlan(p);
  await putGoals(goals);
  await putWeight(today, p.weightKg);
  await putProfile(p, goals, true);
}

/** Ajustes › Perfil: refaz o plano só quando pedido; metas e perfil sempre. */
export async function saveProfile(
  p: Profile,
  mode: GoalsMode,
  rebuildPlan: boolean,
): Promise<void> {
  const goals = resolveGoals(p, mode);
  if (rebuildPlan) await putPlan(p);
  await putGoals(goals);
  await putProfile(p, goals, mode.auto);
}

type ProfileResponse = {
  goal: Profile['goal'] | null;
  sex: Profile['sex'];
  age: number;
  heightCm: number;
  targetKg: number;
  pace: Profile['pace'];
  activity: Profile['activity'];
  level: Profile['level'];
  place: Profile['place'];
  equipment: Profile['equipment'];
  trainingDays: number[];
  minutes: Profile['minutes'];
  split: Profile['split'];
  limits: Profile['limits'];
  goals: { auto: boolean; kcal: number; proteinG: number } | null;
};

/**
 * Perfil salvo com o peso do último registro. null quando não há o que editar:
 * a API ainda sem perfil (404), quem pulou o questionário ou quem nunca se pesou.
 */
export async function getProfile(): Promise<{
  profile: Profile;
  goals: GoalsMode;
} | null> {
  const [resposta, weights] = await Promise.all([
    apiFetch('/api/v1/me/profile'),
    getWeights(),
  ]);
  if (resposta.status === 404) return null;
  if (!resposta.ok)
    throw new Error(`Falha ao carregar o perfil (${resposta.status})`);
  const b: ProfileResponse = await resposta.json();
  const last = [...weights].sort((x, y) => x.date.localeCompare(y.date)).pop();
  if (!b.goal || !last) return null;
  return {
    profile: {
      goal: b.goal,
      sex: b.sex,
      age: b.age,
      heightCm: b.heightCm,
      weightKg: last.kg,
      targetKg: b.targetKg,
      pace: b.pace,
      activity: b.activity,
      level: b.level,
      place: b.place,
      equipment: b.equipment,
      days: b.trainingDays,
      minutes: b.minutes,
      split: b.split,
      limits: b.limits,
    },
    goals: b.goals
      ? { auto: b.goals.auto, kcal: b.goals.kcal, proteinG: b.goals.proteinG }
      : { auto: true, kcal: 0, proteinG: 0 },
  };
}
