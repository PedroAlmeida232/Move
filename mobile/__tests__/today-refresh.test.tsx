import { screen } from '@testing-library/react-native';
import { Tabs, Stack } from 'expo-router';
import { renderRouter, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import Hoje from '../app/(tabs)/index';
import { getMealHistory } from '../src/features/meal/api';
import { getAchievements } from '../src/features/progress/api';
import { getWeights } from '../src/features/weight/api';
import { getPlan, getWorkouts } from '../src/features/workout/api';
import { fakeToday } from '../test-utils/fakeToday';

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

beforeEach(() => {
  jest.resetAllMocks();
  fakeToday(new Date(2026, 10, 27, 9, 0)); // sexta
  (getPlan as jest.Mock).mockResolvedValue({
    days: [
      {
        weekday: 5,
        name: 'Costas',
        exercises: [{ id: 'e1', name: 'Serrote', sets: 1, reps: '10' }],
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

function Raiz() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(abas)" />
    </Stack>
  );
}
function Abas() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="outra" />
    </Tabs>
  );
}
const rotas = {
  _layout: Raiz,
  '(abas)/_layout': Abas,
  '(abas)/index': Hoje,
  '(abas)/outra': () => <Text>Outra tela</Text>,
};

it('ao voltar para o Hoje (depois do treino), busca o histórico de novo', async () => {
  await renderRouter(rotas, { initialUrl: '/' });
  await screen.findByRole('button', { name: 'Começar treino' });

  (getWorkouts as jest.Mock).mockResolvedValue([
    {
      id: 'w1',
      performedAt: '2026-11-27T12:00:00.000Z',
      finished: true,
      sets: [
        {
          exerciseId: 'Serrote',
          setNumber: 1,
          kg: null,
          reps: null,
          done: true,
        },
      ],
    },
  ]);
  await testRouter.navigate('/outra');
  await testRouter.navigate('/');

  expect(await screen.findByText('Treino de hoje concluído')).toBeOnTheScreen();
});
