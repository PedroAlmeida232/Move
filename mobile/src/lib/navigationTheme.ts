import { DarkTheme, DefaultTheme } from 'expo-router';

import { themes } from './theme';

/** Cores do Ritmo para a navegação: cabeçalhos (Ajustes) e fundo das telas na transição. */
export function navigationTheme(scheme: 'light' | 'dark' | null | undefined) {
  const dark = scheme === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const t = dark ? themes.dark : themes.light;
  return {
    ...base,
    dark,
    colors: {
      ...base.colors,
      primary: t.blue,
      background: t.bg,
      card: t.bg,
      text: t.ink,
      border: t.sep,
    },
  };
}
