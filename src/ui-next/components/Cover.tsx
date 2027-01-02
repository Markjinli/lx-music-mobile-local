import { memo, useEffect, useState } from 'react'
import { StyleSheet, Text as RNText, View, type StyleProp, type ViewStyle } from 'react-native'
import Image from '@/components/common/Image'
import { coverPairFor, firstChar } from '../utils'

export interface CoverProps {
  title?: string
  url?: string | null
  seed?: string | number
  size: number
  radius?: number
  style?: StyleProp<ViewStyle>
  hideText?: boolean
}

export function coverUrlFromMeta(meta?: { picUrl?: string | null } | null): string | null | undefined {
  return meta?.picUrl
}

export const Cover = memo(({ title, url, seed, size, radius, style, hideText }: CoverProps) => {
  const [error, setError] = useState(false)
  const pair = coverPairFor(seed ?? title ?? '')
  useEffect(() => {
    setError(false)
  }, [url])
  const r = radius ?? Math.max(10, Math.round(size * 0.24))
  return (
    <View style={[{
      width: size,
      height: size,
      borderRadius: r,
      backgroundColor: pair[0],
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    }, style]}>
      <View style={{
        position: 'absolute',
        width: size * 1.15,
        height: size * 1.15,
        borderRadius: size,
        right: -size * 0.32,
        bottom: -size * 0.4,
        backgroundColor: pair[1],
        opacity: 0.88,
      }} />
      <View style={{
        position: 'absolute',
        width: size * 0.72,
        height: size * 0.72,
        borderRadius: size * 0.4,
        left: -size * 0.22,
        top: -size * 0.26,
        backgroundColor: 'rgba(255, 255, 255, 0.17)',
      }} />
      {hideText
        ? null
        : (
            <RNText style={{
              fontSize: Math.round(size * 0.4),
              fontWeight: '800',
              color: 'rgba(255, 255, 255, 0.94)',
              textShadowColor: 'rgba(0, 0, 0, 0.25)',
              textShadowOffset: { width: 0, height: 2 },
              textShadowRadius: 8,
            }}>{firstChar(title)}</RNText>
          )}
      {url && !error
        ? (
            <Image
              url={url}
              style={StyleSheet.absoluteFillObject}
              onError={() => { setError(true) }}
            />
          )
        : null}
    </View>
  )
})

Cover.displayName = 'Cover'
