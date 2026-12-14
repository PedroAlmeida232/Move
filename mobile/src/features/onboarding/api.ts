import { buildPlan } from '../../domain/plan-builder';
import { dailyGoals, goalLabel, type Profile } from '../../domain/profile';
import { apiFetch } from '../../lib/api';
import { putWeight } from '../weight/api';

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

/**
 * Grava o plano montado, as metas do dia, o peso de hoje e, por último, o perfil
 * com o primeiro acesso concluído: se algo falhar antes, a pessoa ainda verá o
 * primeiro acesso na próxima vez.
 */
export async function saveOnboarding(p: Profile, today: string): Promise<void> {
  const goals = dailyGoals(p);
  const days = buildPlan(p).map((d) => ({
    ...d,
    exercises: d.exercises.map((e) => ({ ...e, side: null, note: null })),
  }));
  await put(
    '/api/v1/plan',
    { profile: { name: null, goal: goalLabel(p.goal) }, days },
    'o plano',
  );
  await put(
    '/api/v1/meals/goals',
    { kcal: goals.kcal, proteinG: goals.proteinG },
    'as metas',
  );
  await putWeight(today, p.weightKg);
  await put(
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
      goals: { auto: true, ...goals },
    },
    'o perfil',
  );
}
