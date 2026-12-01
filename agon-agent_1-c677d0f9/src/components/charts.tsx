import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient as SvgGradient, Stop, Line } from 'react-native-svg';
import { useApp } from '../context/AppContext';
import { compact } from '../lib/format';
import { Txt } from './ui';

export type BarPoint = { label: string; value: number; highlight?: boolean };

export function BarChart({ data, height = 170, color, style }: { data: BarPoint[]; height?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const { theme, isRTL } = useApp();
  const max = Math.max(1, ...data.map((d) => d.value));
  const barColor = color ?? theme.primary;
  const plot = height - 42;
  return (
    <View style={[{ height, flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, style]}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <View key={f} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 26 + f * plot, height: 1, backgroundColor: theme.divider }} />
      ))}
      {data.map((d, i) => {
        const h = Math.max(5, (d.value / max) * plot);
        const active = d.highlight ?? i === data.length - 1;
        return (
          <View key={`${d.label}-${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Txt size={9} weight="b" color={active ? barColor : theme.faint} align="center" style={{ marginBottom: 4 }}>
              {d.value > 0 ? compact(d.value) : '—'}
            </Txt>
            <View style={{ width: '48%', maxWidth: 30, height: h, borderRadius: 8, backgroundColor: active ? barColor : `${barColor}45`, overflow: 'hidden' }}>
              {active ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: 'rgba(255,255,255,0.45)' }} /> : null}
            </View>
            <Txt size={9.5} weight="m" color={theme.muted} align="center" style={{ marginTop: 7 }}>{d.label}</Txt>
          </View>
        );
      })}
    </View>
  );
}

export type DonutSegment = { value: number; color: string; label: string };

export function DonutChart({ segments, size = 150, thickness = 16, centerLabel, centerValue }: {
  segments: DonutSegment[]; size?: number; thickness?: number; centerLabel?: string; centerValue?: string;
}) {
  const { theme } = useApp();
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const radius = (size - thickness) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const rings = segments.filter((s) => s.value > 0).map((s, i) => {
    const len = total > 0 ? (s.value / total) * circumference : 0;
    const dashOffset = -offset;
    offset += len;
    return (
      <Circle
        key={`${s.label}-${i}`}
        cx={c} cy={c} r={radius}
        stroke={s.color}
        strokeWidth={thickness}
        strokeLinecap="butt"
        fill="none"
        strokeDasharray={`${Math.max(0, len - (segments.length > 1 ? 3 : 0))} ${circumference}`}
        strokeDashoffset={dashOffset}
        transform={`rotate(-90 ${c} ${c})`}
      />
    );
  });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={c} cy={c} r={radius} stroke={theme.surfaceAlt} strokeWidth={thickness} fill="none" />
        {rings}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        {centerValue ? <Txt size={17} weight="x" align="center">{centerValue}</Txt> : null}
        {centerLabel ? <Txt size={10} color={theme.muted} align="center">{centerLabel}</Txt> : null}
      </View>
    </View>
  );
}

export function Sparkline({ values, height = 56, color, width = 220 }: { values: number[]; height?: number; color?: string; width?: number }) {
  const { theme } = useApp();
  const stroke = color ?? theme.accent;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const range = Math.max(1, max - min);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((v, i) => ({ x: i * step, y: height - 6 - ((v - min) / range) * (height - 14) }));
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const last = points[points.length - 1];
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <Defs>
        <SvgGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={stroke} stopOpacity="0.35" />
          <Stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </SvgGradient>
      </Defs>
      <Line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke={theme.divider} strokeWidth="1" />
      <Path d={area} fill="url(#sparkFill)" />
      <Path d={line} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {last ? <Circle cx={last.x} cy={last.y} r="3.5" fill={stroke} /> : null}
    </Svg>
  );
}

export function Legend({ items }: { items: Array<{ label: string; value: string; color: string }> }) {
  const { theme } = useApp();
  return (
    <View style={{ flex: 1, gap: 10 }}>
      {items.map((it) => (
        <View key={it.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: it.color }} />
          <Txt size={11.5} color={theme.muted} style={{ flex: 1 }} line={1}>{it.label}</Txt>
          <Txt size={11.5} weight="b" line={1}>{it.value}</Txt>
        </View>
      ))}
    </View>
  );
}
