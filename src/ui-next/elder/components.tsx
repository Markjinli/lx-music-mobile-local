import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text as RNText,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import Image from '@/components/common/Image'
import { useDrag } from '@/utils/hooks'
import { firstChar, hashSeed, viewSong } from '../utils'
import { useElderTheme, ELDER_COVER_COLORS } from './theme'

export const ElderCover = memo(({
  title,
  url,
  placeholderIcon,
  seed,
  size,
  radius,
  textSize,
  style,
}: {
  title?: string
  url?: string | null
  placeholderIcon?: 'album' | 'music_time'
  seed?: string | number
  size: number
  radius?: number
  textSize?: number
  style?: StyleProp<ViewStyle>
}) => {
  const { scale } = useElderTheme()
  const [error, setError] = useState(false)
  useEffect(() => { setError(false) }, [url])
  const color = ELDER_COVER_COLORS[hashSeed(seed ?? title ?? '') % ELDER_COVER_COLORS.length]
  const r = radius ?? Math.round(size * 0.24)
  const fontSize = textSize ?? Math.round(size * 0.48 * scale)
  return (
    <View style={[{
      width: size,
      height: size,
      borderRadius: r,
      backgroundColor: color,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }, style]}>
      {placeholderIcon
        ? <Icon name={placeholderIcon} size={Math.round(size * 0.42)} color="rgba(255, 255, 255, 0.92)" />
        : (
            <RNText
              allowFontScaling={false}
              style={{
                fontSize,
                fontWeight: '800',
                color: '#fff',
                textShadowColor: 'rgba(0, 0, 0, 0.25)',
                textShadowOffset: { width: 0, height: 2 },
                textShadowRadius: 8,
              }}
            >{firstChar(title)}</RNText>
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

ElderCover.displayName = 'ElderCover'

export interface ElderSongCardProps {
  music: LX.Music.MusicInfo
  current?: boolean
  playing?: boolean
  loading?: boolean
  onPress: () => void
  editing?: boolean
}

export const ElderSongCard = memo(({ music, current, playing, loading, editing, onPress }: ElderSongCardProps) => {
  const { palette, fs } = useElderTheme()
  const song = viewSong(music)
  const titleColor = current ? palette.accent : palette.text
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        width: '100%',
        minHeight: 96,
        padding: 14,
        borderRadius: 22,
        backgroundColor: current ? palette.accentSoft : palette.surface,
        borderWidth: 2,
        borderColor: current ? palette.accent : palette.border,
      }}
    >
      <ElderCover title={song.name} url={song.pic} seed={song.id || song.name} size={66} radius={16} textSize={Math.round(fs(32))} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <RNText
          allowFontScaling={false}
          numberOfLines={1}
          style={{ fontSize: fs(22), fontWeight: '700', lineHeight: fs(22) * 1.3, color: titleColor }}
        >{song.name}</RNText>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          <RNText
            allowFontScaling={false}
            numberOfLines={1}
            style={{ fontSize: fs(17), color: palette.muted, lineHeight: fs(17) * 1.3, flexShrink: 1 }}
          >{song.singer || '未知歌手'}</RNText>
          {current
            ? (
                <View style={{
                  height: 26,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  backgroundColor: palette.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <RNText allowFontScaling={false} style={{ fontSize: fs(14), fontWeight: '700', color: palette.onAccent }}>
                    {loading ? '正在加载' : playing ? '正在播放' : '已暂停'}
                  </RNText>
                </View>
              )
            : null}
        </View>
      </View>
      <View style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        backgroundColor: editing ? palette.surface2 : current ? palette.accent : palette.accentSoft,
      }}>
        {editing
          ? <RNText allowFontScaling={false} style={{ fontSize: fs(18), fontWeight: '800', color: palette.danger }}>删除</RNText>
          : <Icon name={current && playing ? 'pause' : 'play'} size={28} color={current ? palette.onAccent : palette.accent} />}
      </View>
    </TouchableOpacity>
  )
})

ElderSongCard.displayName = 'ElderSongCard'

export const ElderSwitch = memo(({ value, onChange }: { value: boolean, onChange: (value: boolean) => void }) => {
  const { palette } = useElderTheme()
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start()
  }, [value, anim])

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => { onChange(!value) }}
      style={{
        width: 68,
        height: 40,
        borderRadius: 20,
        backgroundColor: value ? palette.accent : palette.surface2,
        borderWidth: 2,
        borderColor: value ? palette.accent : palette.border,
        flexShrink: 0,
      }}
    >
      <Animated.View style={{
        position: 'absolute',
        top: 3,
        left: 4,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#fff',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: '#d0d0d0',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 3,
        transform: [{
          translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, 26] }),
        }],
      }} />
    </TouchableOpacity>
  )
})

ElderSwitch.displayName = 'ElderSwitch'

export const ElderEmptyNote = memo(({ text, style }: { text: string, style?: StyleProp<ViewStyle> }) => {
  const { palette, fs } = useElderTheme()
  return (
    <View style={[{
      marginHorizontal: 4,
      marginTop: 18,
      padding: 20,
      borderRadius: 20,
      backgroundColor: palette.surface,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: palette.borderStrong,
    }, style]}>
      <RNText allowFontScaling={false} style={{ fontSize: fs(19), lineHeight: fs(19) * 1.7, color: palette.text2 }}>
        {text}
      </RNText>
    </View>
  )
})

ElderEmptyNote.displayName = 'ElderEmptyNote'

export const ElderSlider = memo(({ value, max }: { value: number, max: number }) => {
  const { palette } = useElderTheme()
  const [draging, setDraging] = useState(false)
  const [dragProgress, setDragProgress] = useState(0)
  const durationRef = useRef(max)
  useEffect(() => { durationRef.current = max }, [max])

  const handleSetProgress = useCallback((progress: number) => {
    if (durationRef.current > 0) {
      global.app_event.setProgress(progress * durationRef.current)
    }
  }, [])

  const {
    onLayout,
    onDragStart,
    onDragEnd,
    onDrag,
  } = useDrag(handleSetProgress, setDraging, setDragProgress)

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        onDrag(gestureState.dx)
      },
      onPanResponderGrant: (evt, gestureState) => {
        onDragStart(gestureState.dx, evt.nativeEvent.locationX)
      },
      onPanResponderRelease: () => {
        onDragEnd()
      },
      onPanResponderTerminate: () => {
        onDragEnd()
      },
    }),
  ).current

  const ratio = draging
    ? dragProgress
    : (max > 0 ? Math.max(0, Math.min(1, value / max)) : 0)
  const pct: `${number}%` = `${ratio * 100}%`

  return (
    <View
      style={{ height: 48, justifyContent: 'center' }}
      onLayout={onLayout}
      {...panResponder.panHandlers}
    >
      <View style={{ height: 8, borderRadius: 4, backgroundColor: palette.surface2, overflow: 'hidden' }}>
        <View style={{ height: 8, width: pct, borderRadius: 4, backgroundColor: palette.accent }} />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 11,
          left: pct,
          marginLeft: -13,
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: palette.accent,
          borderWidth: 4,
          borderColor: palette.surface,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 4,
        }}
      />
    </View>
  )
})

ElderSlider.displayName = 'ElderSlider'
