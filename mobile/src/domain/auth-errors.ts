// Credencial errada, e-mail inexistente e senha errada têm a mesma mensagem
// de propósito: não revelamos se um e-mail tem conta.
const WRONG_CREDENTIALS = 'E-mail ou senha incorretos.';

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': WRONG_CREDENTIALS,
  'auth/wrong-password': WRONG_CREDENTIALS,
  'auth/user-not-found': WRONG_CREDENTIALS,
  'auth/invalid-email': 'Informe um e-mail válido.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail.',
  'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/account-exists-with-different-credential':
    'Este e-mail já usa outra forma de entrar. Entre como da primeira vez.',
  'auth/too-many-requests':
    'Muitas tentativas. Aguarde um pouco e tente de novo.',
  'auth/operation-not-allowed':
    'Essa forma de entrar ainda não está ativada. Use outra por enquanto.',
  'auth/network-request-failed':
    'Sem conexão com a internet. Verifique e tente de novo.',
};

const GENERIC = 'Algo deu errado. Tente de novo.';
const MAX_DETAIL = 80;

// O código (ou o começo da mensagem) aparece para quem testa saber a causa.
function detail(error: unknown): string {
  const { code, message } = (error ?? {}) as {
    code?: unknown;
    message?: unknown;
  };
  if (typeof code === 'string' || typeof code === 'number') {
    if (String(code)) return String(code);
  }
  if (typeof message !== 'string' || !message) return '';
  return message.length > MAX_DETAIL
    ? `${message.slice(0, MAX_DETAIL)}…`
    : message;
}

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code === 'string' && MESSAGES[code]) return MESSAGES[code];
  const info = detail(error);
  return info ? `Algo deu errado (${info}). Tente de novo.` : GENERIC;
}
