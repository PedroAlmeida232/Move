import {
  FONT_ASSETS,
  fonts,
  labelType,
  numberType,
  radius,
  shadow,
  space,
  themes,
  touchTarget,
  type,
} from '../src/lib/theme';

// Luminância relativa e razão de contraste (WCAG 2.1), sem biblioteca.
function luminance(hex: string): number {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('tema', () => {
  it('Ritmo: o mesmo azul de ação nos dois temas, com texto branco legível', () => {
    expect(themes.light.action).toBe('#2B67FA');
    expect(themes.dark.action).toBe('#2B67FA');
  });

  it('Ritmo: noite azulada no escuro e gelo no claro', () => {
    expect(themes.dark.bg).toBe('#05070D');
    expect(themes.dark.card).toBe('#121826');
    expect(themes.light.bg).toBe('#F3F5FA');
    expect(themes.light.card).toBe('#FFFFFF');
  });

  it('Ritmo: azul de texto claro no escuro e profundo no claro', () => {
    expect(themes.dark.blue).toBe('#7FA8FF');
    expect(themes.light.blue).toBe('#1A4FE0');
  });

  it('tem as cores novas do Ritmo: fundo fundo, linha e tom apagado', () => {
    for (const t of [themes.light, themes.dark]) {
      expect(t.deep).toMatch(/^#[0-9A-F]{6}$/i);
      expect(t.line).toMatch(/^#[0-9A-F]{6}$/i);
      expect(t.faint).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('tem as mesmas chaves nas duas variantes', () => {
    expect(Object.keys(themes.dark).sort()).toEqual(
      Object.keys(themes.light).sort(),
    );
  });

  it('define a fonte do sistema', () => {
    expect(fonts.system).toContain('system-ui');
  });

  it('Ritmo: Archivo nos títulos, Archivo Narrow nos números e Inter no texto', () => {
    expect(fonts.display).toBe('Archivo_800ExtraBold');
    expect(fonts.displayItalic).toBe('Archivo_800ExtraBold_Italic');
    expect(fonts.number).toBe('ArchivoNarrow_700Bold');
    expect(fonts.text).toBe('Inter_400Regular');
    expect(fonts.textSemibold).toBe('Inter_600SemiBold');
  });

  it('toda fonte usada tem o arquivo carregado no início do app', () => {
    const usadas = [
      fonts.display,
      fonts.displayItalic,
      fonts.number,
      fonts.text,
      fonts.textMedium,
      fonts.textSemibold,
    ];
    expect(Object.keys(FONT_ASSETS).sort()).toEqual(
      [...new Set(usadas)].sort(),
    );
  });
});

describe('escala de texto', () => {
  it('tem exatamente 6 estilos', () => {
    expect(Object.keys(type).sort()).toEqual(
      ['body', 'callout', 'caption', 'headline', 'largeTitle', 'title'].sort(),
    );
  });

  it.each([
    ['largeTitle', 34],
    ['title', 22],
    ['headline', 17],
    ['body', 17],
    ['callout', 15],
    ['caption', 13],
  ] as const)(
    '%s tem tamanho %i e altura de linha maior que o tamanho',
    (k, size) => {
      expect(type[k].fontSize).toBe(size);
      expect(type[k].lineHeight).toBeGreaterThan(size);
    },
  );

  it('títulos em Archivo, destaque em Inter semibold e corpo em Inter regular', () => {
    expect(type.largeTitle.fontFamily).toBe(fonts.display);
    expect(type.title.fontFamily).toBe(fonts.display);
    expect(type.headline.fontFamily).toBe(fonts.textSemibold);
    expect(type.body.fontFamily).toBe(fonts.text);
    expect(type.caption.fontFamily).toBe(fonts.text);
  });

  it('números grandes em Archivo Narrow, com três tamanhos', () => {
    expect(Object.keys(numberType).sort()).toEqual(['l', 'm', 'xl']);
    for (const k of ['xl', 'l', 'm'] as const) {
      expect(numberType[k].fontFamily).toBe(fonts.number);
    }
    expect(numberType.xl.fontSize).toBeGreaterThan(numberType.l.fontSize);
    expect(numberType.l.fontSize).toBeGreaterThan(numberType.m.fontSize);
  });

  it('rótulo em caixa alta, pequeno e espaçado', () => {
    expect(labelType.textTransform).toBe('uppercase');
    expect(labelType.fontSize).toBe(12);
    expect(labelType.letterSpacing).toBeGreaterThan(1);
  });
});

describe('espaços, raios e sombra', () => {
  it('usa só 4, 8, 12, 16, 24 e 32', () => {
    expect(Object.values(space).sort((a, b) => a - b)).toEqual([
      4, 8, 12, 16, 24, 32,
    ]);
  });

  it('alvo de toque tem ao menos 44', () => {
    expect(touchTarget).toBeGreaterThanOrEqual(44);
  });

  it('define raios e sombra de card', () => {
    expect(radius.lg).toBeGreaterThan(radius.md);
    expect(shadow.card).toBeDefined();
  });

  it('Ritmo: cantos generosos, card com 24 e botão com 18', () => {
    expect(radius.lg).toBe(24);
    expect(radius.button).toBe(18);
  });
});

describe('cores', () => {
  const textColors = [
    'ink',
    'muted',
    'blue',
    'danger',
    'sucesso',
    'alerta',
    'erro',
  ] as const;

  describe.each(['light', 'dark'] as const)('tema %s', (mode) => {
    const t = themes[mode];

    it('tem cores de sucesso, alerta e erro', () => {
      expect(t.sucesso).toMatch(/^#[0-9A-F]{6}$/i);
      expect(t.alerta).toMatch(/^#[0-9A-F]{6}$/i);
      expect(t.erro).toMatch(/^#[0-9A-F]{6}$/i);
    });

    it.each(textColors)('%s tem contraste AA sobre o fundo e o card', (c) => {
      expect(contrast(t[c], t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t[c], t.card)).toBeGreaterThanOrEqual(4.5);
    });

    it('tom apagado tem contraste de texto grande (3:1) sobre fundo e card', () => {
      expect(contrast(t.faint, t.bg)).toBeGreaterThanOrEqual(3);
      expect(contrast(t.faint, t.card)).toBeGreaterThanOrEqual(3);
    });

    it('texto dos botões tem contraste AA', () => {
      expect(contrast(t.onBlue, t.action)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.ink, t.fill)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
