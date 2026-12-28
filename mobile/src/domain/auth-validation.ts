const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Contas antigas podem ter 6 caracteres e precisam continuar entrando.
export const MIN_PASSWORD_LENGTH = 6;
export const MIN_NEW_PASSWORD_LENGTH = 8;

const tooShort = (min: number) =>
  `A senha deve ter pelo menos ${min} caracteres.`;

/** Devolve a mensagem de erro, ou `null` se o e-mail é válido. */
export function validateEmail(email: string): string | null {
  return EMAIL.test(email.trim()) ? null : 'Informe um e-mail válido.';
}

/** Devolve a mensagem de erro, ou `null` se a senha é válida. */
export function validatePassword(password: string): string | null {
  return password.length >= MIN_PASSWORD_LENGTH
    ? null
    : tooShort(MIN_PASSWORD_LENGTH);
}

/** Senha de conta nova: mais longa que o mínimo aceito para entrar. */
export function validateNewPassword(password: string): string | null {
  return password.length >= MIN_NEW_PASSWORD_LENGTH
    ? null
    : tooShort(MIN_NEW_PASSWORD_LENGTH);
}
