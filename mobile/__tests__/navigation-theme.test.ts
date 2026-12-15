import { navigationTheme } from '../src/lib/navigationTheme';
import { themes } from '../src/lib/theme';

describe('tema da navegação (cabeçalhos e fundo das telas empilhadas)', () => {
  it.each([
    ['dark', themes.dark, true],
    ['light', themes.light, false],
  ] as const)('%s usa as cores do Ritmo', (scheme, t, dark) => {
    const nav = navigationTheme(scheme);

    expect(nav.dark).toBe(dark);
    expect(nav.colors).toMatchObject({
      background: t.bg,
      card: t.bg,
      text: t.ink,
      primary: t.blue,
      border: t.sep,
    });
  });

  it('sem esquema conhecido, fica no claro', () => {
    expect(navigationTheme(null).colors.background).toBe(themes.light.bg);
  });
});
