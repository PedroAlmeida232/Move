import { screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import Hoje from '../app/(tabs)/index';
import { getMealHistory } from '../src/features/meal/api';
import { getAchievements } from '../src/features/progress/api';
import { getWeights } from '../src/features/weight/api';
import { getPlan, getWorkouts } from '../src/features/workout/api';
import { fakeToday } from '../test-utils/fakeToday';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/lib/auth', () => ({ useDisplayName: () => null }));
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
  useRouter: () => ({ push: jest.fn() }),
  useLocalSearchParams: jest.fn(),
}));

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date(2026, 10, 27, 9, 0)); // sexta
  (getPlan as jest.Mock).mockResolvedValue({
    days: [
      {
        weekday: 5,
        name: 'Costas',
        exercises: [{ id: 'e1', name: 'Serrote', sets: 2, reps: '10' }],
      },
    ],
  });
  (getWorkouts as jest.Mock).mockResolvedValue([]);
  (getMealHistory as jest.Mock).mockResolvedValue({
    meals: [],
    goals: { kcal: 2000, protein: 100, carbs: 0, fat: 0 },
  });
  (getWeights as jest.Mock).mockResolvedValue([]);
  (getAchievements as jest.Mock).mockResolvedValue([]);
});
afterEach(() => jest.useRealTimers());

it('vindo do Plano com iniciar, o Hoje já abre o treino', async () => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({ iniciar: '1' });
  await renderScreen(<Hoje />);

  expect(
    await screen.findByLabelText('Carga da série 1 de Serrote'),
  ).toBeOnTheScreen();
});

it('sem iniciar, o treino espera o Começar treino', async () => {
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  await renderScreen(<Hoje />);

  expect(
    await screen.findByRole('button', { name: 'Começar treino' }),
  ).toBeOnTheScreen();
  expect(
    screen.queryByLabelText('Carga da série 1 de Serrote'),
  ).not.toBeOnTheScreen();
});
