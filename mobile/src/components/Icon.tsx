import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type Shape =
  | { kind: 'path'; d: string }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rx: number };

const p = (d: string): Shape => ({ kind: 'path', d });
const c = (cx: number, cy: number, r: number): Shape => ({ kind: 'circle', cx, cy, r });
const rect = (x: number, y: number, w: number, h: number, rx: number): Shape => ({ kind: 'rect', x, y, w, h, rx });

const ICONS = {
  home: [p('M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'), p('M9 22V12h6v10')],
  search: [c(11, 11, 8), p('M21 21l-4.35-4.35')],
  ticket: [p('M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z'), p('M13 5v2'), p('M13 11v2'), p('M13 17v2')],
  calendar: [rect(3, 4, 18, 18, 2), p('M16 2v4'), p('M8 2v4'), p('M3 10h18')],
  'map-pin': [p('M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'), c(12, 10, 3)],
  clock: [c(12, 12, 10), p('M12 6v6l4 2')],
  eye: [p('M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z'), c(12, 12, 3)],
  'arrow-left': [p('M19 12H5'), p('M12 19l-7-7 7-7')],
  'arrow-right': [p('M5 12h14'), p('M12 5l7 7-7 7')],
  'chevron-left': [p('M15 18l-6-6 6-6')],
  'chevron-right': [p('M9 18l6-6-6-6')],
  'chevron-down': [p('M6 9l6 6 6-6')],
  'chevron-up': [p('M18 15l-6-6-6 6')],
  plus: [p('M12 5v14'), p('M5 12h14')],
  minus: [p('M5 12h14')],
  x: [p('M18 6L6 18'), p('M6 6l12 12')],
  check: [p('M20 6L9 17l-5-5')],
  'check-circle': [p('M22 11.08V12a10 10 0 1 1-5.93-9.14'), p('M22 4L12 14.01l-3-3')],
  'x-circle': [c(12, 12, 10), p('M15 9l-6 6'), p('M9 9l6 6')],
  'alert-circle': [c(12, 12, 10), p('M12 8v4'), p('M12 16h.01')],
  info: [c(12, 12, 10), p('M12 16v-4'), p('M12 8h.01')],
  download: [p('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'), p('M7 10l5 5 5-5'), p('M12 15V3')],
  share: [p('M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8'), p('M16 6l-4-4-4 4'), p('M12 2v13')],
  shield: [p('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z')],
  'log-out': [p('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'), p('M16 17l5-5-5-5'), p('M21 12H9')],
  'log-in': [p('M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'), p('M10 17l5-5-5-5'), p('M15 12H3')],
  lock: [rect(3, 11, 18, 11, 2), p('M7 11V7a5 5 0 0 1 10 0v4')],
  edit: [p('M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7'), p('M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z')],
  trash: [p('M3 6h18'), p('M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2')],
  'bar-chart': [p('M12 20V10'), p('M18 20V4'), p('M6 20v-4')],
  users: [p('M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'), c(9, 7, 4), p('M23 21v-2a4 4 0 0 0-3-3.87'), p('M16 3.13a4 4 0 0 1 0 7.75')],
  user: [p('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'), c(12, 7, 4)],
  mail: [rect(2, 4, 20, 16, 2), p('M22 6l-10 7L2 6')],
  tag: [p('M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z'), c(7, 7, 1)],
  sliders: [p('M4 21v-7'), p('M4 10V3'), p('M12 21v-9'), p('M12 8V3'), p('M20 21v-5'), p('M20 12V3'), p('M1 14h6'), p('M9 8h6'), p('M17 16h6')],
  filter: [p('M22 3H2l8 9.46V19l4 2v-8.54L22 3z')],
  refresh: [p('M23 4v6h-6'), p('M1 20v-6h6'), p('M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15')],
  card: [rect(1, 4, 22, 16, 2), p('M1 10h22')],
  zap: [p('M13 2L3 14h9l-1 8 10-12h-9l1-8z')],
  image: [rect(3, 3, 18, 18, 2), c(8.5, 8.5, 1.5), p('M21 15l-5-5L5 21')],
  scan: [p('M3 7V5a2 2 0 0 1 2-2h2'), p('M17 3h2a2 2 0 0 1 2 2v2'), p('M21 17v2a2 2 0 0 1-2 2h-2'), p('M7 21H5a2 2 0 0 1-2-2v-2'), p('M7 12h10')],
  list: [p('M8 6h13'), p('M8 12h13'), p('M8 18h13'), p('M3 6h.01'), p('M3 12h.01'), p('M3 18h.01')],
  dollar: [p('M12 1v22'), p('M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6')],
  'trending-up': [p('M23 6l-9.5 9.5-5-5L1 18'), p('M17 6h6v6')],
  send: [p('M22 2L11 13'), p('M22 2l-7 20-4-9-9-4 22-7z')],
  'external-link': [p('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'), p('M15 3h6v6'), p('M10 14L21 3')],
  briefcase: [rect(2, 7, 20, 14, 2), p('M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16')],
  activity: [p('M22 12h-4l-3 9L9 3l-3 9H2')],
  inbox: [p('M22 12h-6l-2 3h-4l-2-3H2'), p('M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z')],
  'file-text': [p('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'), p('M14 2v6h6'), p('M16 13H8'), p('M16 17H8'), p('M10 9H8')],
  heart: [p('M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z')],
  timer: [p('M10 2h4'), p('M12 14l3-3'), c(12, 14, 8)],
  percent: [p('M19 5L5 19'), c(6.5, 6.5, 2.5), c(17.5, 17.5, 2.5)],
  globe: [c(12, 12, 10), p('M2 12h20'), p('M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z')],
  dashboard: [rect(3, 3, 7, 7, 1), rect(14, 3, 7, 7, 1), rect(14, 14, 7, 7, 1), rect(3, 14, 7, 7, 1)],
  ban: [c(12, 12, 10), p('M4.93 4.93l14.14 14.14')],
  history: [p('M3 3v5h5'), p('M3.05 13A9 9 0 1 0 6 5.3L3 8'), p('M12 7v5l4 2')],
  'arrow-up': [p('M12 19V5'), p('M5 12l7-7 7 7')],
  'more-horizontal': [c(12, 12, 1), c(19, 12, 1), c(5, 12, 1)],
  copy: [rect(9, 9, 13, 13, 2), p('M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1')],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 20, color = '#f1f5f9', strokeWidth = 2, style }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      {ICONS[name].map((shape, i) => {
        switch (shape.kind) {
          case 'path':
            return <Path key={i} d={shape.d} />;
          case 'circle':
            return <Circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} />;
          default:
            return <Rect key={i} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.rx} />;
        }
      })}
    </Svg>
  );
}
