import { useMemo } from 'react'
import { useTheme } from '@/store/theme/hook'

export interface NextPalette {
  isDark: boolean
  bg: string
  surface: string
  surface2: string
  surface3: string
  border: string
  borderStrong: string
  text: string
  text2: string
  muted: string
  accent: string
  accent2: string
  accentSoft: string
  onAccent: string
  danger: string
  success: string
  overlay: string
  dock: string
  coverPairs: ReadonlyArray<readonly [string, string]>
}

export const COVER_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['#ff7a59', '#ff3d6e'],
  ['#4f8cff', '#7a4dff'],
  ['#19c39a', '#0a9fe0'],
  ['#f7b733', '#ef4444'],
  ['#a855f7', '#ec4899'],
  ['#12b8a6', '#4f6ef7'],
  ['#f472b6', '#8b5cf6'],
  ['#38bdf8', '#1d4ed8'],
]

const parseBrightness = (color: string): number => {
  const rgb = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgb) return 0.299 * Number(rgb[1]) + 0.587 * Number(rgb[2]) + 0.114 * Number(rgb[3])
  const hex = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)
  if (hex) {
    const value = hex[1].length === 3
      ? hex[1].split('').map(c => c + c).join('')
      : hex[1]
    return 0.299 * parseInt(value.slice(0, 2), 16) + 0.587 * parseInt(value.slice(2, 4), 16) + 0.114 * parseInt(value.slice(4, 6), 16)
  }
  return 120
}

export const useNextPalette = (): NextPalette => {
  const theme = useTheme()
  return useMemo(() => {
    const dark = theme.isDark
    const accent = theme['c-primary'] || (dark ? '#7c6cff' : '#6256f5')
    const accent2 = theme['c-primary-light-200'] || accent
    const brightness = parseBrightness(accent)
    return {
      isDark: dark,
      bg: dark ? '#080a0f' : '#f4f5f8',
      surface: dark ? '#141923' : '#ffffff',
      surface2: dark ? '#1b2230' : '#f1f3f8',
      surface3: dark ? '#242d3e' : '#e7eaf1',
      border: dark ? 'rgba(255, 255, 255, 0.065)' : 'rgba(15, 23, 42, 0.08)',
      borderStrong: dark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(15, 23, 42, 0.16)',
      text: dark ? '#eef1f7' : '#121826',
      text2: dark ? '#b9c1d0' : '#3b4558',
      muted: dark ? '#7e8798' : '#7c8698',
      accent,
      accent2,
      accentSoft: theme['c-primary-alpha-900'] || (dark ? 'rgba(124, 108, 255, 0.15)' : 'rgba(98, 86, 245, 0.1)'),
      onAccent: brightness > 165 ? '#0b0d12' : '#ffffff',
      danger: '#ff5c7a',
      success: '#35d07f',
      overlay: dark ? 'rgba(2, 4, 8, 0.62)' : 'rgba(15, 23, 42, 0.38)',
      dock: dark ? 'rgba(8, 10, 15, 0.96)' : 'rgba(244, 245, 248, 0.96)',
      coverPairs: COVER_PAIRS,
    }
  }, [theme])
}

export const cardShadow = (isDark: boolean) => ({
  shadowColor: '#000',
  shadowOpacity: isDark ? 0.34 : 0.12,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 7 },
  elevation: 5,
})
