import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { userEvent } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '../app/_layout';
import PrimeiroAcesso from '../app/primeiro-acesso';
import { useOnboarding } from '../src/features/onboarding/OnboardingGate';
import {
  getOnboardingStatus,
  skipOnboarding,
} from '../src/features/onboarding/api';

jest.mock('../src/features/onboarding/api', () => ({
  getOnboardingStatus: jest.fn(),
  saveOnboarding: jest.fn(),
  skipOnboarding: jest.fn(),
}));

const status = getOnboardingStatus as jest.Mock;

const rotas = {
  _layout: RootLayout,
  'primeiro-acesso': PrimeiroAcesso,
  // Rota solta, como app/catalogo.tsx: não pode virar o destino do portão.
  catalogo: () => <Text>Tela Catálogo</Text>,
  '(tabs)/_layout': () => <Stack />,
  '(tabs)/index': function Hoje() {
    const { restart } = useOnboarding();
    return (
      <Text accessibilityRole="button" onPress={restart}>
        Tela Hoje
      </Text>
    );
  },
  '(auth)/_layout': () => <Stack />,
  '(auth)/entrar': () => <Text>Tela Entrar</Text>,
};

let emitir: (user: { uid: string } | null) => void;

async function abrir() {
  await renderRouter(rotas, { initialUrl: '/' });
  await act(async () => emitir({ uid: 'u1' }));
}

beforeEach(() => {
  jest.resetAllMocks();
  (getAuth as jest.Mock).mockReturnValue({});
  (onAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => {
    emitir = callback;
    return jest.fn();
  });
});

describe('portão do primeiro acesso', () => {
  it('conta nova cai no primeiro acesso', async () => {
    status.mockResolvedValue('pendente');
    await abrir();
    expect(await screen.findByText('Agora, o seu ritmo.')).toBeOnTheScreen();
    expect(screen.queryByText('Tela Hoje')).toBeNull();
  });

  it('conta nova não cai numa rota solta, como o catálogo', async () => {
    status.mockResolvedValue('pendente');
    await abrir();
    expect(await screen.findByText('Agora, o seu ritmo.')).toBeOnTheScreen();
    expect(screen.queryByText('Tela Catálogo')).toBeNull();
  });

  it('quem já fez abre direto no app', async () => {
    status.mockResolvedValue('feito');
    await abrir();
    expect(await screen.findByText('Tela Hoje')).toBeOnTheScreen();
  });

  it('se a API falhar, abre o app (pergunta de novo na próxima vez)', async () => {
    status.mockRejectedValue(new Error('sem rede'));
    await abrir();
    expect(await screen.findByText('Tela Hoje')).toBeOnTheScreen();
  });

  it('ao pular, o app abre no Hoje', async () => {
    status.mockResolvedValue('pendente');
    (skipOnboarding as jest.Mock).mockResolvedValue(undefined);
    await abrir();
    await userEvent.press(
      await screen.findByRole('button', {
        name: /Agora não, só quero explorar/,
      }),
    );
    expect(await screen.findByText('Tela Hoje')).toBeOnTheScreen();
  });

  it('refazer o questionário volta ao primeiro acesso', async () => {
    status.mockResolvedValue('feito');
    await abrir();
    await userEvent.press(await screen.findByText('Tela Hoje'));
    expect(await screen.findByText('Agora, o seu ritmo.')).toBeOnTheScreen();
  });

  it('sem sessão, não consulta o perfil', async () => {
    await renderRouter(rotas, { initialUrl: '/entrar' });
    await act(async () => emitir(null));
    expect(await screen.findByText('Tela Entrar')).toBeOnTheScreen();
    expect(status).not.toHaveBeenCalled();
  });
});
