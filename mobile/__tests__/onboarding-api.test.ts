import { apiFetch } from '../src/lib/api';
import {
  getOnboardingStatus,
  saveOnboarding,
  skipOnboarding,
} from '../src/features/onboarding/api';
import type { Profile } from '../src/domain/profile';

jest.mock('../src/lib/api', () => ({ apiFetch: jest.fn() }));

const mockFetch = apiFetch as jest.Mock;
const resposta = (status: number, body?: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});
const corpo = (n: number) => JSON.parse(mockFetch.mock.calls[n][1].body);

const perfil: Profile = {
  goal: 'perder',
  sex: 'm',
  age: 29,
  heightCm: 178,
  weightKg: 84,
  targetKg: 78,
  pace: 'moderado',
  activity: 'sentado',
  level: 'intermediario',
  place: 'academia',
  equipment: [],
  days: [1, 4],
  minutes: 30,
  split: 'auto',
  limits: ['joelho'],
};

beforeEach(() => jest.resetAllMocks());

describe('getOnboardingStatus', () => {
  it('pendente quando o perfil ainda não tem data de primeiro acesso', async () => {
    mockFetch.mockResolvedValue(resposta(200, { onboardedAt: null }));
    await expect(getOnboardingStatus()).resolves.toBe('pendente');
    expect(mockFetch).toHaveBeenCalledWith('/api/v1/me/profile');
  });

  it('feito quando já concluiu ou pulou', async () => {
    mockFetch.mockResolvedValue(
      resposta(200, { onboardedAt: '2026-12-14T15:00:00Z' }),
    );
    await expect(getOnboardingStatus()).resolves.toBe('feito');
  });

  it('API sem o endpoint (404) não prende ninguém no primeiro acesso', async () => {
    mockFetch.mockResolvedValue(resposta(404));
    await expect(getOnboardingStatus()).resolves.toBe('feito');
  });

  it('outro erro vira exceção', async () => {
    mockFetch.mockResolvedValue(resposta(500));
    await expect(getOnboardingStatus()).rejects.toThrow('(500)');
  });
});

describe('skipOnboarding', () => {
  it('grava que a pessoa pulou', async () => {
    mockFetch.mockResolvedValue(resposta(200, {}));
    await skipOnboarding();
    expect(mockFetch).toHaveBeenCalledWith('/api/v1/me/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onboarding: 'pulado' }),
    });
  });

  it('erro vira exceção', async () => {
    mockFetch.mockResolvedValue(resposta(500));
    await expect(skipOnboarding()).rejects.toThrow('(500)');
  });
});

describe('saveOnboarding', () => {
  it('grava plano, metas, peso de hoje e por último o perfil concluído', async () => {
    mockFetch.mockResolvedValue(
      resposta(200, { date: '2026-12-14', weightKg: 84, waistCm: null }),
    );

    await saveOnboarding(perfil, '2026-12-14');

    expect(mockFetch.mock.calls.map((c) => [c[0], c[1].method])).toEqual([
      ['/api/v1/plan', 'PUT'],
      ['/api/v1/meals/goals', 'PUT'],
      ['/api/v1/weight/2026-12-14', 'PUT'],
      ['/api/v1/me/profile', 'PUT'],
    ]);

    const plano = corpo(0);
    expect(plano.profile).toEqual({ name: null, goal: 'Perder gordura' });
    expect(plano.days.map((d: { weekday: number }) => d.weekday)).toEqual([
      1, 4,
    ]);
    expect(plano.days[0].name).toBe('Corpo inteiro A');
    expect(plano.days[0].exercises).toHaveLength(4);
    expect(plano.days[0].exercises[0]).toEqual({
      name: 'Supino reto com barra',
      sets: 4,
      reps: '10-12',
      side: null,
      note: null,
    });

    expect(corpo(1)).toEqual({ kcal: 1800, proteinG: 170 });
    expect(corpo(2)).toEqual({ weightKg: 84, waistCm: null });
    expect(corpo(3)).toEqual({
      onboarding: 'concluido',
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
      minutes: 30,
      split: 'auto',
      limits: ['joelho'],
      goals: { auto: true, kcal: 1800, proteinG: 170, waterL: 2.9 },
    });
  });

  it('para na primeira falha, sem marcar o primeiro acesso como feito', async () => {
    mockFetch.mockResolvedValueOnce(resposta(200, {}));
    mockFetch.mockResolvedValueOnce(resposta(400));
    await expect(saveOnboarding(perfil, '2026-12-14')).rejects.toThrow('(400)');
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('falha no plano também para tudo', async () => {
    mockFetch.mockResolvedValueOnce(resposta(500));
    await expect(saveOnboarding(perfil, '2026-12-14')).rejects.toThrow('(500)');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('falha ao gravar o perfil vira exceção', async () => {
    mockFetch.mockResolvedValueOnce(resposta(200, {}));
    mockFetch.mockResolvedValueOnce(resposta(200, {}));
    mockFetch.mockResolvedValueOnce(
      resposta(200, { date: '2026-12-14', weightKg: 84, waistCm: null }),
    );
    mockFetch.mockResolvedValueOnce(resposta(503));
    await expect(saveOnboarding(perfil, '2026-12-14')).rejects.toThrow('(503)');
  });
});
