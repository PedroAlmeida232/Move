import { screen, within } from '@testing-library/react-native';

import Ajustes from '../app/ajustes';
import { useAuth } from '../src/lib/auth';
import { renderScreen } from '../test-utils/renderScreen';

jest.mock('../src/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('../src/features/account/api', () => ({ deleteAccount: jest.fn() }));

beforeEach(() => {
  jest.resetAllMocks();
  (useAuth as jest.Mock).mockReturnValue({
    signOut: jest.fn(),
    user: { email: 'pedro@move.app', displayName: 'Pedro Almeida' },
  });
});

describe('Ajustes no layout do design', () => {
  it('o topo mostra o perfil com a inicial, o nome e o e-mail', async () => {
    await renderScreen(<Ajustes />);

    const perfil = screen.getByTestId('perfil');
    expect(
      within(perfil).getByText('P', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(within(perfil).getByText('Pedro Almeida')).toBeOnTheScreen();
    expect(within(perfil).getByText('pedro@move.app')).toBeOnTheScreen();
    expect(
      screen.queryByRole('header', { name: 'Conta' }),
    ).not.toBeOnTheScreen();
  });

  it('sem nome no perfil, usa o e-mail e a inicial dele', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      signOut: jest.fn(),
      user: { email: 'ana@move.app', displayName: null },
    });
    await renderScreen(<Ajustes />);

    const perfil = screen.getByTestId('perfil');
    expect(
      within(perfil).getByText('A', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(within(perfil).getByText('ana@move.app')).toBeOnTheScreen();
  });

  it('em Privacidade, Exportar meus dados vem antes da política', async () => {
    await renderScreen(<Ajustes />);

    const nomes = screen
      .getAllByRole('button')
      .map((b) => b.props.accessibilityLabel as string)
      .filter(
        (n) => n === 'Exportar meus dados' || n === 'Política de privacidade',
      );
    expect(nomes).toEqual(['Exportar meus dados', 'Política de privacidade']);
  });

  it('Sair e Excluir conta ficam juntos no último card', async () => {
    await renderScreen(<Ajustes />);

    const conta = screen.getByTestId('card-conta');
    expect(
      within(conta).getByRole('button', { name: 'Sair' }),
    ).toBeOnTheScreen();
    expect(
      within(conta).getByRole('button', { name: 'Excluir conta' }),
    ).toBeOnTheScreen();
  });
});
