import { screen, userEvent, within } from '@testing-library/react-native';

import Hoje from '../app/(tabs)/index';
import { getMealHistory } from '../src/features/meal/api';
import { getAchievements } from '../src/features/progress/api';
import { getWeights } from '../src/features/weight/api';
import { getPlan, getWorkouts } from '../src/features/workout/api';
import { useDisplayName } from '../src/lib/auth';
import { fonts } from '../src/lib/theme';
import { fakeToday } from '../test-utils/fakeToday';
import { renderScreen } from '../test-utils/renderScreen';

const mockPush = jest.fn();
jest.mock('../src/lib/auth', () => ({ useDisplayName: jest.fn() }));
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
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({}),
}));

// Sexta-feira, 27/11/2026, 9h.
const plano = {
  days: [
    {
      weekday: 5,
      name: 'Costas e postura',
      exercises: [
        { id: 'e1', name: 'Serrote', sets: 2, reps: '10' },
        { id: 'e2', name: 'Face pull', sets: 2, reps: '12' },
        { id: 'e3', name: 'Prancha', sets: 3, reps: '30 s' },
      ],
    },
  ],
};
const treino = (dia: string) => ({
  id: dia,
  performedAt: `${dia}T15:00:00.000Z`,
  finished: true,
  sets: [
    { exerciseId: 'Serrote', setNumber: 1, kg: null, reps: null, done: true },
  ],
});

function dados({
  weights = [] as { date: string; kg: number; waistCm: null }[],
} = {}) {
  (getPlan as jest.Mock).mockResolvedValue(plano);
  (getWorkouts as jest.Mock).mockResolvedValue([
    treino('2026-11-26'),
    treino('2026-11-27'),
  ]);
  (getMealHistory as jest.Mock).mockResolvedValue({
    meals: [
      {
        id: 'm1',
        date: '2026-11-27',
        name: 'x',
        kcal: 1200,
        protein: 10,
        carbs: 0,
        fat: 0,
      },
    ],
    goals: { kcal: 2000, protein: 100, carbs: 0, fat: 0 },
  });
  (getWeights as jest.Mock).mockResolvedValue(weights);
  (getAchievements as jest.Mock).mockResolvedValue([]);
}

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date(2026, 10, 27, 9, 0));
});
afterEach(() => jest.useRealTimers());

describe('Hoje no layout do design', () => {
  it('o topo mostra a data e a saudação como título', async () => {
    (useDisplayName as jest.Mock).mockReturnValue('Pedro Almeida');
    dados();
    await renderScreen(<Hoje />);

    expect(
      await screen.findByRole('header', { name: 'Bom dia, Pedro' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Sexta · 27 nov')).toBeOnTheScreen();
  });

  it('o botão de Ajustes mostra a inicial do nome', async () => {
    (useDisplayName as jest.Mock).mockReturnValue('Pedro Almeida');
    dados();
    await renderScreen(<Hoje />);

    const ajustes = await screen.findByRole('button', { name: 'Ajustes' });
    expect(within(ajustes).getByText('P')).toBeOnTheScreen();
  });

  it('o card do treino mostra quantos exercícios e o tempo estimado', async () => {
    dados();
    await renderScreen(<Hoje />);

    expect(
      await screen.findByText('3 exercícios · cerca de 20 min'),
    ).toBeOnTheScreen();
  });

  it('os blocos trazem recorde, barra de calorias, variação de peso e quanto falta de nível', async () => {
    dados({
      weights: [
        { date: '2026-11-01', kg: 82, waistCm: null },
        { date: '2026-11-27', kg: 81.2, waistCm: null },
      ],
    });
    await renderScreen(<Hoje />);

    expect(
      await screen.findByRole('button', {
        name: 'Sequência: 2 dias. Recorde: 2',
      }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Calorias: 1.200 de 2.000 kcal' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('barra-calorias')).toHaveStyle({ width: '60%' });
    expect(
      screen.getByRole('button', { name: 'Peso: 81,2 kg. −0,8 kg em 30 dias' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('−0,8 kg em 30 dias')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: /^Nível 1: Iniciante\. \d+% para Ativo$/,
      }),
    ).toBeOnTheScreen();
  });

  it('tocar num bloco abre a aba dele', async () => {
    dados({ weights: [{ date: '2026-11-27', kg: 81.2, waistCm: null }] });
    const user = userEvent.setup();
    await renderScreen(<Hoje />);

    await user.press(
      await screen.findByRole('button', { name: 'Peso: 81,2 kg' }),
    );
    await user.press(screen.getByRole('button', { name: /^Calorias/ }));
    await user.press(screen.getByRole('button', { name: /^Sequência/ }));
    await user.press(screen.getByRole('button', { name: /^Nível/ }));

    expect(mockPush.mock.calls.map((c) => c[0])).toEqual([
      '/peso',
      '/dieta',
      '/progresso',
      '/progresso',
    ]);
  });

  it('o nome do nível vem em itálico, como no design', async () => {
    dados();
    await renderScreen(<Hoje />);

    expect(await screen.findByText('Iniciante')).toHaveStyle({
      fontFamily: fonts.displayItalic,
    });
  });
});
