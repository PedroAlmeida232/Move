import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { formatNumber } from '../../domain/format';
import { adjust } from '../../domain/onboarding';
import {
  fonts,
  labelType,
  numberType,
  radius,
  space,
  touchTarget,
  type,
  useTheme,
} from '../../lib/theme';
import { Icon } from '../../lib/ui/Icon';

/** Título das perguntas: a palavra do meio em itálico azul. */
export function QuestionTitle({
  a,
  b,
  c,
  sub,
}: {
  a: string;
  b: string;
  c: string;
  sub: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.titleBox}>
      <Text
        accessibilityRole="header"
        style={[type.largeTitle, { color: theme.ink }]}
      >
        {a}
        <Text style={{ fontFamily: fonts.displayItalic, color: theme.blue }}>
          {b}
        </Text>
        {c}
      </Text>
      <Text style={[type.callout, { color: theme.muted }]}>{sub}</Text>
    </View>
  );
}

/** Cartão de escolha única: fica azul quando escolhido. */
export function ChoiceCard({
  title,
  sub,
  checked,
  onPress,
  art,
  aside,
  children,
  tall,
}: {
  title: string;
  sub?: string;
  checked: boolean;
  onPress: () => void;
  art?: (color: string) => ReactNode;
  aside?: (color: string) => ReactNode;
  children?: (checked: boolean) => ReactNode;
  tall?: boolean;
}) {
  const theme = useTheme();
  const ink = checked ? theme.onBlue : theme.ink;
  const subInk = checked ? theme.onBlue : theme.muted;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={sub ? `${title}, ${sub}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        tall && styles.cardTall,
        {
          backgroundColor: checked ? theme.action : theme.card,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {art ? art(checked ? theme.onBlue : theme.blue) : null}
      <View style={styles.cardText}>
        <Text style={[type.headline, { color: ink }]}>{title}</Text>
        {sub ? (
          <Text style={[type.caption, styles.sub, { color: subInk }]}>
            {sub}
          </Text>
        ) : null}
        {children?.(checked)}
      </View>
      {aside ? aside(checked ? theme.onBlue : theme.blue) : null}
    </Pressable>
  );
}

/** Desenho de linha (objetivos e lugares), na mesma família do logo. */
export function Glyph({
  d,
  color,
  width = 46,
  height = 24,
  stroke = 2.6,
}: {
  d: string;
  color: string;
  width?: number;
  height?: number;
  stroke?: number;
}) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Barrinhas de 1 a `total` (quanto se mexe, quanto treina). */
export function Meter({
  level,
  total,
  color,
  checked,
}: {
  level: number;
  total: number;
  color: string;
  checked: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.meter}>
      {Array.from({ length: total }, (_, k) => (
        <View
          key={k}
          style={[
            styles.meterBar,
            {
              height: 10 + (k * 18) / (total - 1),
              backgroundColor:
                k < level ? color : checked ? theme.tint : theme.line,
            },
          ]}
        />
      ))}
    </View>
  );
}

/** Pílulas que ligam e desligam (sexo, equipamentos). */
export function Pill({
  label,
  selected,
  onPress,
  role = 'button',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  role?: 'button' | 'radio';
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={
        role === 'radio' ? { checked: selected } : { selected }
      }
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.pill,
        { backgroundColor: selected ? theme.action : theme.card },
      ]}
    >
      <Text
        style={[type.headline, { color: selected ? theme.onBlue : theme.ink }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Controle segmentado (ritmo, tempo por treino). */
export function Segments<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; sub?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.segments, { backgroundColor: theme.deep }]}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.sub ? `${o.label}, ${o.sub}` : o.label}
            onPress={() => onChange(o.value)}
            style={[
              styles.segment,
              { backgroundColor: on ? theme.card : undefined },
            ]}
          >
            <Text
              style={[type.headline, { color: on ? theme.ink : theme.muted }]}
            >
              {o.label}
            </Text>
            {o.sub ? (
              <Text style={[type.caption, { color: theme.muted }]}>
                {o.sub}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Roda de números: o do meio é o escolhido; os vizinhos se tocam. */
export function Wheel({
  label,
  unit,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const theme = useTheme();
  return (
    <View accessibilityRole="none" style={styles.wheelBox}>
      <Text style={[type.callout, { color: theme.muted }]}>{label}</Text>
      <View style={[styles.wheel, { backgroundColor: theme.card }]}>
        <View style={[styles.wheelPick, { backgroundColor: theme.tint }]} />
        {[-2, -1, 0, 1, 2].map((d) => {
          const v = value + d;
          const ok = v >= min && v <= max;
          const center = d === 0;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${v} ${unit}`}
              accessibilityState={{ selected: center, disabled: !ok }}
              disabled={!ok}
              onPress={() => onChange(v)}
              style={styles.wheelItem}
            >
              {ok ? (
                <Text
                  style={[
                    center ? numberType.l : numberType.m,
                    {
                      color: center ? theme.ink : theme.muted,
                      opacity: center ? 1 : Math.abs(d) === 1 ? 0.7 : 0.35,
                    },
                  ]}
                >
                  {v}
                </Text>
              ) : null}
              {center ? (
                <Text style={[type.caption, { color: theme.blue }]}>
                  {unit}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const PX_PER_KG = 60;

/** Régua de peso: arrasta para os lados ou usa − e +, de 100 em 100 g. */
export function WeightRuler({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const theme = useTheme();
  // Onde o dedo encostou e o peso naquele momento.
  const drag = useRef({ x: 0, value });

  const ticks: { x: number; major: boolean; kg: number }[] = [];
  const first = Math.floor(value * 2) / 2 - 3;
  for (let k = 0; k <= 12; k++) {
    const kg = first + k * 0.5;
    ticks.push({ x: 175 + (kg - value) * PX_PER_KG, major: kg % 1 === 0, kg });
  }

  return (
    <View style={styles.ruler}>
      <View style={styles.bigRow}>
        <Text
          accessibilityLiveRegion="polite"
          style={[numberType.xl, { color: theme.ink }]}
        >
          {formatNumber(value)}
        </Text>
        <Text style={[type.title, styles.unit, { color: theme.muted }]}>
          kg
        </Text>
      </View>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          drag.current = { x: e.nativeEvent.pageX, value };
        }}
        onResponderMove={(e) => {
          const steps = Math.round(
            (drag.current.x - e.nativeEvent.pageX) / (PX_PER_KG / 10),
          );
          onChange(adjust(drag.current.value, steps / 10, 35, 250));
        }}
        style={styles.rulerTrack}
      >
        <Svg width="100%" height={76} viewBox="0 0 350 76">
          {ticks.map((t) => (
            <Line
              key={t.kg}
              x1={t.x}
              x2={t.x}
              y1={8}
              y2={t.major ? 38 : 24}
              stroke={t.major ? theme.faint : theme.line}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}
          <Line
            x1={175}
            x2={175}
            y1={0}
            y2={46}
            stroke={theme.action}
            strokeWidth={4}
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <View style={styles.stepper}>
        <RoundButton
          label="Diminuir 100 gramas"
          text="−"
          onPress={() => onChange(adjust(value, -0.1, 35, 250))}
        />
        <RoundButton
          label="Aumentar 100 gramas"
          text="+"
          onPress={() => onChange(adjust(value, 0.1, 35, 250))}
        />
      </View>
    </View>
  );
}

export function RoundButton({
  label,
  text,
  onPress,
  deep,
}: {
  label: string;
  text: string;
  onPress: () => void;
  deep?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.round,
        { backgroundColor: deep ? theme.deep : theme.card },
      ]}
    >
      <Text style={[type.title, { color: theme.ink }]}>{text}</Text>
    </Pressable>
  );
}

/** Curva do peso de hoje até a meta (rápida no começo, mais lenta no fim). */
export function ForecastChart({
  from,
  to,
  label,
  dates,
}: {
  from: number;
  to: number;
  label: string;
  dates: [string, string, string];
}) {
  const theme = useTheme();
  const lo = Math.min(from, to) - 1;
  const hi = Math.max(from, to) + 1;
  const y = (kg: number) => 24 + ((hi - kg) / (hi - lo)) * 150;
  let line = '';
  for (let n = 0; n <= 24; n++) {
    const x = n / 24;
    const e = 1 - Math.pow(1 - x, 1.7);
    line += `${n ? 'L' : 'M'}${(12 + x * 326).toFixed(1)} ${y(from + (to - from) * e).toFixed(1)} `;
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width="100%" height={200} viewBox="0 0 350 200">
        <Line
          x1={12}
          x2={338}
          y1={y(to)}
          y2={y(to)}
          stroke={theme.blue}
          strokeWidth={1.5}
          strokeDasharray="3 6"
          opacity={0.6}
        />
        <Path d={`${line}L338 200 L12 200 Z`} fill={theme.tint} />
        <Path
          d={line}
          fill="none"
          stroke={theme.action}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={12} cy={y(from)} r={5} fill={theme.ink} />
        <Circle cx={338} cy={y(to)} r={8} fill={theme.action} />
      </Svg>
      <View style={styles.chartDates}>
        {dates.map((d) => (
          <Text key={d} style={[type.caption, { color: theme.muted }]}>
            {d}
          </Text>
        ))}
      </View>
    </View>
  );
}

const SPOTS: { region: string; label: string; x: number; y: number }[] = [
  { region: 'pescoco', label: 'Pescoço', x: 100, y: 60 },
  { region: 'ombro', label: 'Ombro', x: 70, y: 78 },
  { region: 'ombro', label: 'Ombro', x: 130, y: 78 },
  { region: 'lombar', label: 'Lombar', x: 100, y: 126 },
  { region: 'punho', label: 'Punho', x: 46, y: 176 },
  { region: 'punho', label: 'Punho', x: 154, y: 176 },
  { region: 'quadril', label: 'Quadril', x: 86, y: 160 },
  { region: 'quadril', label: 'Quadril', x: 114, y: 160 },
  { region: 'joelho', label: 'Joelho', x: 82, y: 228 },
  { region: 'joelho', label: 'Joelho', x: 118, y: 228 },
];

export const REGION_LABEL: Record<string, string> = {
  pescoco: 'Pescoço',
  ombro: 'Ombro',
  lombar: 'Lombar',
  punho: 'Punho',
  quadril: 'Quadril',
  joelho: 'Joelho',
};

/** Boneco com pontos para tocar onde dói. */
export function BodyMap({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (region: string) => void;
}) {
  const theme = useTheme();
  return (
    <View accessibilityLabel="Regiões do corpo" style={styles.body}>
      <Svg width={200} height={300} viewBox="0 0 200 300">
        <Circle
          cx={100}
          cy={30}
          r={20}
          fill="none"
          stroke={theme.line}
          strokeWidth={6}
        />
        <Path
          d="M100 54V64M68 78H132M74 78L82 156H118L126 78M68 78L52 130L46 176M132 78L148 130L154 176M86 158L82 228L84 290M114 158L118 228L116 290"
          fill="none"
          stroke={theme.line}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {SPOTS.map((s) => {
        const on = selected.includes(s.region);
        return (
          <Pressable
            key={`${s.region}-${s.x}`}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            accessibilityState={{ selected: on }}
            onPress={() => onToggle(s.region)}
            style={[styles.spot, { left: s.x - 22, top: s.y - 22 }]}
          >
            <View
              style={[
                styles.dot,
                {
                  width: on ? 20 : 14,
                  height: on ? 20 : 14,
                  backgroundColor: on ? theme.action : theme.faint,
                  borderColor: theme.bg,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Lista da montagem do plano: cada item ganha um check quando fica pronto. */
export function GeneratingList({
  items,
  done,
}: {
  items: string[];
  done: number;
}) {
  const theme = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={styles.genList}>
      {items.map((text, k) => {
        const ok = done > k;
        return (
          <View key={text} style={styles.genItem}>
            <View
              style={[
                styles.genDot,
                { backgroundColor: ok ? theme.action : theme.line },
              ]}
            >
              {ok ? (
                <Icon name="checkmark" color={theme.onBlue} size={15} />
              ) : null}
            </View>
            <Text
              style={[
                type.body,
                {
                  color: ok
                    ? theme.ink
                    : done === k
                      ? theme.muted
                      : theme.faint,
                },
              ]}
            >
              {text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function Caps({ children, color }: { children: string; color: string }) {
  return <Text style={[labelType, { color }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  titleBox: { gap: space.sm },
  card: {
    minHeight: 84,
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  cardTall: {
    minHeight: 150,
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardText: {
    flex: 1,
    gap: space.xs,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  sub: { opacity: 0.85 },
  meter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.xs,
    height: 28,
  },
  meterBar: { width: 6, borderRadius: 3 },
  pill: {
    flex: 1,
    minHeight: 56,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  segments: {
    flexDirection: 'row',
    gap: space.xs,
    padding: 5,
    borderRadius: radius.button,
  },
  segment: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xs,
  },
  wheelBox: { gap: space.sm },
  wheel: {
    height: 84,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  wheelPick: {
    position: 'absolute',
    left: '50%',
    top: space.md,
    bottom: space.md,
    width: 92,
    marginLeft: -46,
    borderRadius: radius.md,
  },
  wheelItem: {
    flex: 1,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruler: { gap: space.sm },
  bigRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: space.sm,
  },
  unit: { paddingBottom: space.md },
  rulerTrack: { height: 76 },
  stepper: { flexDirection: 'row', justifyContent: 'center', gap: space.md },
  round: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartDates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
  },
  body: { width: 200, height: 300 },
  spot: {
    position: 'absolute',
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { borderRadius: radius.sm, borderWidth: 3 },
  genList: { gap: space.md },
  genItem: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  genDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
