import { apiFetch } from '../src/lib/api';
import { getProfile, saveProfile } from '../src/features/onboarding/api';
import type { Profile } from '../src/domain/profile';

jest.mock('../src/lib/api', () => ({ apiFetch: jest.fn() }));
jest.mock('../src/lib/time', () => ({ todayKey: () => '2026-12-14' }));

const mockFetch = apiFetch as jest.Mock;
const resposta = (status: number, body?: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});
const corpo = (n: number) => JSON.parse(mockFetch.mock.calls[n][1].body);

const salvo = {
  onboardedAt: '2026-12-10T12:00:00Z',
  goal: 'perder',
  sex: 'm',
  age: 29,
  heightCm: 178,
  targetKg: 78,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  trainingDays: [1, 4],
  minutes: 60,
  split: 'auto',
  limits: ['joelho'],
  goals: { auto: false, kcal: 2100, proteinG: 160, waterL: 2.9 },
};

const perfil: Profile = {
  goal: 'perder',
  sex: 'm',
  age: 29,
  heightCm: 178,
  weightKg: 83.4,
  targetKg: 78,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  days: [1, 4],
  minutes: 60,
  split: 'auto',
  limits: ['joelho'],
};

function api(profile: ReturnType<typeof resposta>, weights: unknown[] = []) {
  mockFetch.mockImplementation(async (path: string) =>
    path.startsWith('/api/v1/weight') ? resposta(200, weights) : profile,
  );
}

beforeEach(() => jest.resetAllMocks());

describe('getProfile', () => {
  it('junta o perfil salvo com o último peso registrado', async () => {
    api(resposta(200, salvo), [
      { date: '2026-12-01', weightKg: 84.6, waistCm: null },
      { date: '2026-12-12', weightKg: 83.4, waistCm: null },
      { date: '2026-12-05', weightKg: 84, waistCm: null },
    ]);
    await expect(getProfile()).resolves.toEqual({
      profile: perfil,
      goals: { auto: false, kcal: 2100, proteinG: 160 },
    });
    expect(mockFetch).toHaveBeenCalledWith('/api/v1/me/profile');
  });

  it('sem metas salvas, usa o automático', async () => {
    api(resposta(200, { ...salvo, goals: null }), [
      { date: '2026-12-12', weightKg: 83.4, waistCm: null },
    ]);
    const r = await getProfile();
    expect(r?.goals).toEqual({ auto: true, kcal: 0, proteinG: 0 });
  });

  it('null quando a pessoa pulou o questionário', async () => {
    api(resposta(200, { onboardedAt: '2026-12-10T12:00:00Z', goal: null }), [
      { date: '2026-12-12', weightKg: 83.4, waistCm: null },
    ]);
    await expect(getProfile()).resolves.toBeNull();
  });

  it('null sem nenhum peso registrado', async () => {
    api(resposta(200, salvo), []);
    await expect(getProfile()).resolves.toBeNull();
  });

  it('null quando a API ainda não tem o perfil (404)', async () => {
    api(resposta(404));
    await expect(getProfile()).resolves.toBeNull();
  });

  it('outro erro vira exceção', async () => {
    api(resposta(500));
    await expect(getProfile()).rejects.toThrow('(500)');
  });
});

describe('saveProfile', () => {
  it('refaz o plano quando pedido, grava as metas e o perfil', async () => {
    mockFetch.mockResolvedValue(resposta(200, {}));
    await saveProfile(perfil, { auto: false, kcal: 2100, proteinG: 160 }, true);

    expect(mockFetch.mock.calls.map((c) => c[0])).toEqual([
      '/api/v1/plan',
      '/api/v1/meals/goals',
      '/api/v1/me/profile',
    ]);
    expect(corpo(0).days.map((d: { weekday: number }) => d.weekday)).toEqual([
      1, 4,
    ]);
    expect(corpo(1)).toEqual({ kcal: 2100, proteinG: 160 });
    expect(corpo(2)).toMatchObject({
      onboarding: 'concluido',
      trainingDays: [1, 4],
      goals: { auto: false, kcal: 2100, proteinG: 160, waterL: 2.9 },
    });
  });

  it('sem refazer o plano, grava só metas e perfil; no automático, metas da conta', async () => {
    mockFetch.mockResolvedValue(resposta(200, {}));
    await saveProfile(perfil, { auto: true, kcal: 0, proteinG: 0 }, false);
    expect(mockFetch.mock.calls.map((c) => c[0])).toEqual([
      '/api/v1/meals/goals',
      '/api/v1/me/profile',
    ]);
    expect(corpo(0)).toEqual({ kcal: 1800, proteinG: 165 });
    expect(corpo(1).goals).toEqual({
      auto: true,
      kcal: 1800,
      proteinG: 165,
      waterL: 2.9,
    });
  });

  it('falha vira exceção', async () => {
    mockFetch.mockResolvedValue(resposta(500));
    await expect(
      saveProfile(perfil, { auto: true, kcal: 0, proteinG: 0 }, false),
    ).rejects.toThrow('(500)');
  });
});
