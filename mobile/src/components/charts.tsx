import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { theme } from '../theme';
import { Text } from './ui';

const CHART_PAD = 4;

export function AreaChart({
  data,
  color = theme.brand,
  height = 120,
  labels,
}: {
  data: number[];
  color?: string;
  height?: number;
  labels?: string[];
}) {
  const [width, setWidth] = useState(0);
  const values = data.length ? data : [0, 0];
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (width - CHART_PAD * 2) / (values.length - 1) : 0;
  const points = values.map((value, i) => ({
    x: CHART_PAD + i * step,
    y: height - CHART_PAD - (value / max) * (height - CHART_PAD * 2),
  }));
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path d={`${line} L${points[points.length - 1].x} ${height} L${points[0].x} ${height} Z`} fill={color} fillOpacity={0.18} />
          <Path d={line} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      )}
      {labels && labels.length > 1 && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          {labels.map((label, i) => (
            <Text key={`${label}-${i}`} size={11} tone="faint">
              {label}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

export function BarChart({
  data,
  color = theme.brand,
  height = 140,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  const [width, setWidth] = useState(0);
  const max = Math.max(...data.map((d) => d.value), 1);
  const gap = 8;
  const slot = data.length ? width / data.length : 0;
  const barWidth = Math.min(30, Math.max(6, slot - gap));

  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'flex-end', height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 &&
        data.map((d) => {
          const barHeight = (d.value / max) * (height - 26);
          return (
            <View key={d.label} style={{ flex: 1, alignItems: 'center' }}>
              <Text size={10} tone="muted" style={{ marginBottom: 4 }}>
                {d.value || ''}
              </Text>
              <View style={{ width: barWidth, height: Math.max(barHeight, d.value > 0 ? 3 : 0), backgroundColor: color, borderRadius: 6 }} />
              <Text size={10} tone="faint" style={{ marginTop: 6 }} numberOfLines={1}>
                {d.label}
              </Text>
            </View>
          );
        })}
    </View>
  );
}

export function Donut({
  segments,
  size = 120,
  thickness = 16,
  children,
}: {
  segments: { value: number; color: string }[];
  size?: number;
  thickness?: number;
  children?: React.ReactNode;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const slices = segments.reduce<{ color: string; length: number; dash: number }[]>((acc, s) => {
    const length = total ? (s.value / total) * circumference : 0;
    const offset = acc.reduce((sum, slice) => sum + slice.length, 0) + length;
    acc.push({ color: s.color, length, dash: -offset + length });
    return acc;
  }, []);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.surface3} strokeWidth={thickness} fill="none" />
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          {slices.map((s, i) => (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={s.color}
              strokeWidth={thickness}
              fill="none"
              strokeDasharray={`${s.length} ${circumference - s.length}`}
              strokeDashoffset={s.dash}
            />
          ))}
        </G>
      </Svg>
      {children}
    </View>
  );
}

export function BarsLegend({ items }: { items: { label: string; color: string; value: string }[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((item) => (
        <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: item.color, marginRight: 8 }} />
          <Text size={13} tone="text2" style={{ flex: 1 }}>
            {item.label}
          </Text>
          <Text size={13} weight="medium">
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
