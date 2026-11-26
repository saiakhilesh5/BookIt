// Mirrors the web client's palette so both frontends read as one product.
export const theme = {
  bg: '#07070f',
  surface: '#12121f',
  surface2: '#171728',
  surface3: '#1e1e31',
  border: '#232338',
  borderStrong: '#32324d',
  text: '#f1f5f9',
  text2: '#cbd5e1',
  muted: '#94a3b8',
  faint: '#64748b',
  brand: '#8b5cf6',
  brandDeep: '#7c3aed',
  brandLight: '#c4b5fd',
  accent: '#d946ef',
  green: '#34d399',
  amber: '#fbbf24',
  rose: '#fb7185',
  red: '#f43f5e',
  sky: '#38bdf8',
  radius: 12,
  radiusLg: 16,
} as const;

export type Tone = 'brand' | 'green' | 'amber' | 'rose' | 'sky' | 'neutral';

export const toneColors: Record<Tone, { fg: string; bg: string }> = {
  brand: { fg: theme.brandLight, bg: 'rgba(139, 92, 246, 0.14)' },
  green: { fg: theme.green, bg: 'rgba(52, 211, 153, 0.12)' },
  amber: { fg: theme.amber, bg: 'rgba(251, 191, 36, 0.12)' },
  rose: { fg: theme.rose, bg: 'rgba(251, 113, 133, 0.12)' },
  sky: { fg: theme.sky, bg: 'rgba(56, 189, 248, 0.12)' },
  neutral: { fg: theme.muted, bg: 'rgba(148, 163, 184, 0.12)' },
};
