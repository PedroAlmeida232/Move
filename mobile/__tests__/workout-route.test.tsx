import { screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import Treino from '../app/treino';
import { getMealHistory } from '../src/features/meal/api';
import { getAchievements } from '../src/features/progress/api';
import { getWeights } from '../src/features/weight/api';
import { getPlan, getWorkouts, postWorkout } from '../src/features/workout/api';
import { fakeToday } from '../test-utils/fakeToday';
import { renderScreen } from '../test-utils/renderScreen';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  selectionAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('../src/features/workout/api', () => ({
  getPlan: jest.fn(),
  getWorkouts: jest.fn(),
  postWorkout: jest.fn(),
}));
jest.mock('../src/features/meal/api', () => ({ getMealHistory: jest.fn() }));
jest.mock('../src/features/weight/api', () => ({ getWeights: jest.fn() }));
jest.mock('../src/features/progress/api', () => ({
  getAchievements: jest.fn(),
}));

// Sexta, 20/11. O plano tem treino na sexta.
const plano = {
  days: [
    {
      weekday: 5,
      name: 'Costas',
      exercises: [
        { id: 'e1', name: 'Serrote', sets: 2, reps: '10' },
        { id: 'e2', name: 'Face pull', sets: 2, reps: '12' },
      ],
    },
  ],
};
const treinos = (n: number, ultimoDia: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `w${i}`,
    performedAt: `2026-11-${String(ultimoDia - i).padStart(2, '0')}T15:00:00.000Z`,
    finished: true,
    sets: [
      { exerciseId: 'Serrote', setNumber: 1, kg: 14, reps: 10, done: true },
    ],
  }));

function historico({
  plan = plano as unknown,
  sessions = [] as unknown[],
} = {}) {
  (getPlan as jest.Mock).mockResolvedValue(plan);
  (getWorkouts as jest.Mock).mockResolvedValue(sessions);
  (getMealHistory as jest.Mock).mockResolvedValue({
    meals: [],
    goals: { kcal: 2000, protein: 140, carbs: 0, fat: 0 },
  });
  (getWeights as jest.Mock).mockResolvedValue([]);
  (getAchievements as jest.Mock).mockResolvedValue([]);
}

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date('2026-11-20T15:00:00Z'));
});
afterEach(() => jest.useRealTimers());

async function concluir(user: ReturnType<typeof userEvent.setup>) {
  for (const nome of ['Serrote', 'Face pull']) {
    for (const n of [1, 2]) {
      await user.press(
        await screen.findByRole('checkbox', {
          name: `Concluir série ${n} de ${nome}`,
        }),
      );
      await user.press(screen.getByRole('button', { name: 'Pular descanso' }));
    }
    if (nome === 'Serrote') {
      await user.press(
        screen.getByRole('button', { name: 'Próximo exercício' }),
      );
    }
  }
  await user.press(screen.getByRole('button', { name: 'Concluir treino' }));
  await screen.findByText('Treino concluído!');
}

describe('tela do treino em andamento', () => {
  it('abre o treino de hoje, com a carga da última vez do histórico', async () => {
    historico({ sessions: treinos(1, 13) });
    await renderScreen(<Treino />);

    expect(
      await screen.findByRole('header', { name: 'Serrote' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Da última vez · 14 kg × 10')).toBeOnTheScreen();
  });

  it('salva o treino na API com o nome de cada exercício', async () => {
    historico();
    (postWorkout as jest.Mock).mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await concluir(user);

    expect(postWorkout).toHaveBeenCalledWith(
      expect.objectContaining({ finished: true }),
      { e1: 'Serrote', e2: 'Face pull' },
    );
  });

  it('um treino que sobe de nível mostra a celebração', async () => {
    // 8 treinos anteriores × 60 = 480 XP; o de hoje soma 4 séries × 10 + 50 = 90 → 570 (Ativo)
    historico({ sessions: treinos(8, 19) });
    (postWorkout as jest.Mock).mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await concluir(user);

    expect(await screen.findByText('Nível novo!')).toBeOnTheScreen();
    expect(screen.getByText('Você chegou ao nível Ativo.')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
  });

  it('um treino que não sobe de nível não celebra', async () => {
    historico();
    (postWorkout as jest.Mock).mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await concluir(user);

    expect(screen.queryByText('Nível novo!')).not.toBeOnTheScreen();
  });

  it('se o histórico não carregou, o treino funciona e não celebra', async () => {
    historico({ sessions: treinos(8, 19) });
    (getWorkouts as jest.Mock).mockReset().mockRejectedValue(new Error('rede'));
    (postWorkout as jest.Mock).mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await concluir(user);

    expect(screen.queryByText('Nível novo!')).not.toBeOnTheScreen();
  });

  it('voltar fecha a tela', async () => {
    historico();
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await user.press(
      await screen.findByRole('button', { name: 'Voltar para Hoje' }),
    );
    expect(mockBack).toHaveBeenCalled();
  });

  it('em dia de descanso, avisa e deixa voltar', async () => {
    historico({ plan: { days: [] } });
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    expect(
      await screen.findByText('Hoje não tem treino no plano.'),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Voltar para Hoje' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('erro ao carregar o plano deixa tentar de novo', async () => {
    historico();
    (getPlan as jest.Mock)
      .mockReset()
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce(plano);
    const user = userEvent.setup();
    await renderScreen(<Treino />);

    await user.press(
      await screen.findByRole('button', { name: 'Tentar de novo' }),
    );
    expect(
      await screen.findByRole('header', { name: 'Serrote' }),
    ).toBeOnTheScreen();
  });
});
