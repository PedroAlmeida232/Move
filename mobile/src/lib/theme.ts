import { Platform, useColorScheme } from 'react-native';

// Ritmo: noite azulada no escuro (o tema principal) e gelo no claro, só azuis.
// Toda cor de texto tem contraste AA (≥ 4,5:1) sobre bg e card; faint é só para
// texto grande e decoração (≥ 3:1).
export const themes = {
  light: {
    bg: '#F3F5FA',
    card: '#FFFFFF',
    // Fundo de controles sobre o card (segmentos, trilhos).
    deep: '#E9EEF8',
    line: '#DCE3F0',
    ink: '#0A0F1C',
    muted: '#4B5670',
    faint: '#7A86A3',
    sep: '#DCE3F0',
    fill: '#E9EEF8',
    // Azul de texto e ícones.
    blue: '#1A4FE0',
    // Fundo do botão principal: onBlue tem contraste AA sobre ela.
    action: '#2B67FA',
    onBlue: '#FFFFFF',
    tint: 'rgba(43,103,250,.12)',
    r2: '#7FA8FF',
    r3: '#9DB8FF',
    danger: '#C62828',
    sucesso: '#1A4FE0',
    alerta: '#9A5B00',
    erro: '#C62828',
    // Véu atrás das folhas que sobem de baixo.
    scrim: 'rgba(2,4,10,.45)',
    // Fundo do botão de ação destrutiva: onBlue (branco) tem contraste AA sobre ela.
    dangerAction: '#C62828',
    // Barra de abas em vidro.
    glass: 'rgba(255,255,255,.74)',
  },
  dark: {
    bg: '#05070D',
    card: '#121826',
    deep: '#0B0F1A',
    line: '#1E2638',
    ink: '#EEF3FF',
    muted: '#9AA6C2',
    faint: '#5A6684',
    sep: '#1E2638',
    fill: '#1E2638',
    blue: '#7FA8FF',
    action: '#2B67FA',
    onBlue: '#FFFFFF',
    tint: 'rgba(43,103,250,.22)',
    r2: '#7FA8FF',
    r3: '#C9D9FF',
    danger: '#FF8A8A',
    sucesso: '#7FA8FF',
    alerta: '#FFB340',
    erro: '#FF8A8A',
    scrim: 'rgba(2,4,10,.6)',
    dangerAction: '#C62828',
    glass: 'rgba(18,24,38,.72)',
  },
};

export type Theme = typeof themes.light;

export const fonts = {
  // Pilha do protótipo web; no app valem as fontes carregadas abaixo.
  system:
    '-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",system-ui,"Segoe UI",Roboto,sans-serif',
  // Títulos e marca: Archivo bem pesada.
  display: 'Archivo_800ExtraBold',
  displayItalic: 'Archivo_800ExtraBold_Italic',
  // Números grandes: Archivo estreita, para caber muito número na tela.
  number: 'ArchivoNarrow_700Bold',
  // Texto: Inter.
  text: 'Inter_400Regular',
  textMedium: 'Inter_500Medium',
  textSemibold: 'Inter_600SemiBold',
  // Compatibilidade: estilos antigos que ainda pedem a fonte "nativa".
  native: 'Inter_400Regular',
} as const;

// Arquivos de cada fonte, carregados antes de o app abrir (FontGate).
export const FONT_ASSETS = {
  Archivo_800ExtraBold: require('@expo-google-fonts/archivo/800ExtraBold/Archivo_800ExtraBold.ttf'),
  Archivo_800ExtraBold_Italic: require('@expo-google-fonts/archivo/800ExtraBold_Italic/Archivo_800ExtraBold_Italic.ttf'),
  ArchivoNarrow_700Bold: require('@expo-google-fonts/archivo-narrow/700Bold/ArchivoNarrow_700Bold.ttf'),
  Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
  Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
} as Record<string, number>;

// Escala de texto: os únicos 6 estilos de texto das telas. A família já define o peso,
// então nenhum estilo leva fontWeight (no Android, peso + família custom troca a fonte).
export const type = {
  largeTitle: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  headline: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.text, fontSize: 17, lineHeight: 24 },
  callout: { fontFamily: fonts.text, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
} as const;

// Números grandes, lidos de relance (peso, calorias, séries, missões).
export const numberType = {
  xl: {
    fontFamily: fonts.number,
    fontSize: 96,
    lineHeight: 96,
    letterSpacing: -1.5,
  },
  l: { fontFamily: fonts.number, fontSize: 42, lineHeight: 46 },
  m: { fontFamily: fonts.number, fontSize: 26, lineHeight: 30 },
} as const;

// Rótulo curto em caixa alta acima de números e seções.
export const labelType = {
  fontFamily: fonts.textSemibold,
  fontSize: 12,
  lineHeight: 16,
  letterSpacing: 1.4,
  textTransform: 'uppercase',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  button: 18,
  full: 999,
} as const;

// Tamanho dos ícones, alinhado à escala de texto.
export const iconSize = { sm: 17, md: 22, lg: 34 } as const;

// Altura mínima de tudo que se toca.
export const touchTarget = 44;

// Sombra leve só no claro; no escuro o card já se destaca do fundo preto.
export const shadow = {
  card: Platform.select({
    ios: {
      shadowColor: '#000000',
      shadowOpacity: 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 2 },
    },
    default: { elevation: 2 },
  }),
  none: {},
} as const;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? themes.dark : themes.light;
}
