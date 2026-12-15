import { authErrorMessage } from '../../src/domain/auth-errors';

describe('authErrorMessage', () => {
  it.each([
    ['auth/invalid-credential', 'E-mail ou senha incorretos.'],
    ['auth/wrong-password', 'E-mail ou senha incorretos.'],
    ['auth/user-not-found', 'E-mail ou senha incorretos.'],
    ['auth/invalid-email', 'Informe um e-mail válido.'],
    ['auth/email-already-in-use', 'Já existe uma conta com esse e-mail.'],
    ['auth/weak-password', 'A senha deve ter pelo menos 6 caracteres.'],
    ['auth/user-disabled', 'Esta conta foi desativada.'],
    [
      'auth/account-exists-with-different-credential',
      'Este e-mail já usa outra forma de entrar. Entre como da primeira vez.',
    ],
    [
      'auth/too-many-requests',
      'Muitas tentativas. Aguarde um pouco e tente de novo.',
    ],
    [
      'auth/operation-not-allowed',
      'Essa forma de entrar ainda não está ativada. Use outra por enquanto.',
    ],
    [
      'auth/network-request-failed',
      'Sem conexão com a internet. Verifique e tente de novo.',
    ],
  ])('traduz %s', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message);
  });

  it('mostra o código quando não sabe traduzir, para achar a causa', () => {
    expect(authErrorMessage({ code: 'auth/qualquer-outro' })).toBe(
      'Algo deu errado (auth/qualquer-outro). Tente de novo.',
    );
    expect(authErrorMessage({ code: 'ERR_REQUEST_UNKNOWN' })).toBe(
      'Algo deu errado (ERR_REQUEST_UNKNOWN). Tente de novo.',
    );
    expect(authErrorMessage({ code: -5 })).toBe(
      'Algo deu errado (-5). Tente de novo.',
    );
  });

  it('sem código, mostra o começo da mensagem do erro', () => {
    expect(authErrorMessage(new Error('Sem token do Google'))).toBe(
      'Algo deu errado (Sem token do Google). Tente de novo.',
    );
    expect(authErrorMessage(new Error('x'.repeat(200)))).toBe(
      `Algo deu errado (${'x'.repeat(80)}…). Tente de novo.`,
    );
  });

  it('usa a mensagem genérica quando o erro não diz nada', () => {
    const generic = 'Algo deu errado. Tente de novo.';
    expect(authErrorMessage({ code: '' })).toBe(generic);
    expect(authErrorMessage(new Error(''))).toBe(generic);
    expect(authErrorMessage(null)).toBe(generic);
    expect(authErrorMessage('texto')).toBe(generic);
  });
});
