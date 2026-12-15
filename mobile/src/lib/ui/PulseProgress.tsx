import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';

import { useTheme } from '../theme';
import { percentA11y, toPercent } from './percent';

const W = 350;
const H = 44;

/** Uma linha com `count` Ms de pulso (o símbolo do Move), de ponta a ponta. */
function pulsePath(count: number): string {
  const step = W / count;
  let d = `M2 34`;
  for (let i = 0; i < count; i++) {
    const x = i * step;
    d += ` H${(x + step * 0.25).toFixed(1)} L${(x + step * 0.36).toFixed(1)} 8 L${(x + step * 0.45).toFixed(1)} 26 L${(x + step * 0.54).toFixed(1)} 8 L${(x + step * 0.65).toFixed(1)} 34`;
  }
  return `${d} H${W - 2}`;
}

/** Progresso desenhado como a linha de pulso da marca, que enche em azul. */
export function PulseProgress({
  label,
  value,
  count = 3,
  color,
}: {
  label: string;
  value: number;
  /** Quantos Ms a linha tem: 3 missões, por exemplo. */
  count?: number;
  color?: string;
}) {
  const theme = useTheme();
  const pct = toPercent(value);
  const d = pulsePath(count);
  const end = (W * pct) / 100;
  return (
    <View {...percentA11y(label, pct)} style={styles.box}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <ClipPath id="feito">
            <Rect x={0} y={0} width={end} height={H} />
          </ClipPath>
        </Defs>
        <Path
          d={d}
          fill="none"
          stroke={theme.line}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d={d}
          fill="none"
          stroke={color ?? theme.action}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          clipPath="url(#feito)"
        />
        {pct > 0 && pct < 100 ? (
          <Circle cx={end} cy={34} r={5} fill={theme.ink} />
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ box: { width: '100%' } });
