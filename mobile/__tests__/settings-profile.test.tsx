import { screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import Ajustes from '../app/ajustes';
import { useAuth } from '../src/lib/auth';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('../src/features/account/api', () => ({ deleteAccount: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

beforeEach(() => {
  jest.resetAllMocks();
  (useAuth as jest.Mock).mockReturnValue({
    signOut: jest.fn(),
    user: { email: 'pedro@exemplo.com' },
  });
});

describe('Perfil em Ajustes', () => {
  it('a linha Perfil abre a edição do perfil', async () => {
    await renderScreen(<Ajustes />);
    await userEvent.press(
      screen.getByRole('button', {
        name: 'Perfil, Objetivo, medidas e treino',
      }),
    );
    expect(router.push).toHaveBeenCalledWith('/perfil');
  });
});
