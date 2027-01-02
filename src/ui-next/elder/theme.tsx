import { createContext, useContext } from 'react'

export type ElderFontMode = 'sm' | 'md' | 'lg' | 'xl'

export const ELDER_FONT_INFO: Record<ElderFontMode, { label: string, scale: number }> = {
  sm: { label: '小', scale: 0.8 },
  md: { label: '中', scale: 0.9 },
  lg: { label: '大', scale: 1.0 },
  xl: { label: '特大', scale: 1.12 },
}

export const ELDER_FONT_MODES: ElderFontMode[] = ['sm', 'md', 'lg', 'xl']

export const PREVIEW_COUNTS = [2, 3, 4] as const
export type PreviewCount = typeof PREVIEW_COUNTS[number]

export interface ElderPalette {
  bg: string
  surface: string
  surface2: string
  text: string
  text2: string
  muted: string
  border: string
  borderStrong: string
  accent: string
  accentStrong: string
  accentSoft: string
  onAccent: string
  buttonBg: string
  buttonText: string
  danger: string
  good: string
  tabText: string
}

export const ELDER_LIGHT: ElderPalette = {
  bg: '#f7f4ec',
  surface: '#ffffff',
  surface2: '#efebe0',
  text: '#151a21',
  text2: '#39424f',
  muted: '#5c6675',
  border: '#d8d2c5',
  borderStrong: '#b9b2a3',
  accent: '#1d5bbd',
  accentStrong: '#164795',
  accentSoft: '#e2edfc',
  onAccent: '#ffffff',
  buttonBg: '#1d5bbd',
  buttonText: '#ffffff',
  danger: '#b42318',
  good: '#16794b',
  tabText: '#45505f',
}

export const ELDER_DARK: ElderPalette = {
  bg: '#0f1319',
  surface: '#181e27',
  surface2: '#232b37',
  text: '#f4f7fb',
  text2: '#d2dae5',
  muted: '#a8b2c1',
  border: '#394453',
  borderStrong: '#586577',
  accent: '#86b4ff',
  accentStrong: '#a9c9ff',
  accentSoft: 'rgba(134, 180, 255, 0.15)',
  onAccent: '#08111f',
  buttonBg: '#6aa5ff',
  buttonText: '#07101d',
  danger: '#ff8f80',
  good: '#68e0a3',
  tabText: '#c4cedb',
}

export const ELDER_COVER_COLORS = [
  '#b45309',
  '#1d4ed8',
  '#b91c1c',
  '#0f766e',
  '#7e22ce',
  '#be185d',
  '#4d7c0f',
  '#0e7490',
  '#6d28d9',
  '#9f1239',
]

export interface ElderThemeValue {
  palette: ElderPalette
  fs: (size: number) => number
  scale: number
  fontMode: ElderFontMode
  setFontMode: (mode: ElderFontMode) => void
  lyricFont: ElderFontMode
  setLyricFont: (mode: ElderFontMode) => void
  preview: PreviewCount
  setPreview: (count: PreviewCount) => void
  dark: boolean
  setDark: (dark: boolean) => void
}

export const ElderThemeContext = createContext<ElderThemeValue | null>(null)

export const useElderTheme = (): ElderThemeValue => {
  const value = useContext(ElderThemeContext)
  if (!value) throw new Error('useElderTheme must be used inside ElderThemeContext')
  return value
}
