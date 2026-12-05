import { screen, userEvent } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import { Appearance } from 'react-native';

import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import Ajustes from '../app/ajustes';
import { FontGate } from '../src/lib/fonts';
import { applyAppearance, loadAppearance } from '../src/lib/appearance';
import { useAuth } from '../src/lib/auth';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc' },
  File: jest.fn(),
}));
jest.mock('../src/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('../src/features/account/api', () => ({ deleteAccount: jest.fn() }));

let salvo: string | null;
const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');

beforeEach(() => {
  jest.clearAllMocks();
  salvo = null;
  (File as unknown as jest.Mock).mockImplementation(() => ({
    get exists() {
      return salvo !== null;
    },
    text: async () => salvo,
    create: jest.fn(),
    write: (t: string) => {
      salvo = t;
    },
  }));
  (useAuth as jest.Mock).mockReturnValue({
    signOut: jest.fn(),
    user: { email: 'p@x.com' },
  });
});

describe('aparência', () => {
  it.each([
    ['escuro', 'dark'],
    ['claro', 'light'],
    ['auto', 'unspecified'],
  ] as const)(
    '%s troca o tema do app inteiro e fica salvo',
    async (escolha, esquema) => {
      await applyAppearance(escolha);

      expect(setColorScheme).toHaveBeenCalledWith(esquema);
      expect(salvo).toBe(escolha);
    },
  );

  it('ao abrir, aplica a escolha salva', async () => {
    salvo = 'claro';
    await expect(loadAppearance()).resolves.toBe('claro');
    expect(setColorScheme).toHaveBeenCalledWith('light');
  });

  it('sem escolha salva (ou com lixo no arquivo), segue o iPhone', async () => {
    await expect(loadAppearance()).resolves.toBe('auto');
    salvo = 'roxo';
    await expect(loadAppearance()).resolves.toBe('auto');
    expect(setColorScheme).not.toHaveBeenCalled();
  });

  it('nos Ajustes, escolher Escuro marca a opção e troca o tema', async () => {
    const user = userEvent.setup();
    await renderScreen(<Ajustes />);

    expect(
      await screen.findByRole('button', { name: 'Automático' }),
    ).toBeSelected();
    await user.press(screen.getByRole('button', { name: 'Escuro' }));

    expect(setColorScheme).toHaveBeenCalledWith('dark');
    expect(
      await screen.findByRole('button', { name: 'Escuro' }),
    ).toBeSelected();
  });

  it('ao abrir o app, a escolha salva vale antes da primeira tela', async () => {
    salvo = 'escuro';
    render(
      <FontGate>
        <Text>app</Text>
      </FontGate>,
    );
    await screen.findByText('app');
    expect(setColorScheme).toHaveBeenCalledWith('dark');
  });
});
