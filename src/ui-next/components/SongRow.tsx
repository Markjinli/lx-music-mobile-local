import { memo, type ReactNode } from 'react'
import {
  StyleSheet,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { Cover } from './Cover'
import { useNextPalette } from '../theme'
import { viewSong, type AnyMusic } from '../utils'
import { IconButton, type IconName } from './Basic'

export interface SongRowProps {
  music: AnyMusic
  rank?: number
  showIndex?: boolean
  active?: boolean
  isPlaying?: boolean
  selectable?: boolean
  selected?: boolean
  onPress?: () => void
  onLongPress?: () => void
  onMore?: () => void
  moreIcon?: IconName
  showCover?: boolean
  showDuration?: boolean
  subtitle?: string
  right?: ReactNode
  style?: StyleProp<ViewStyle>
  compact?: boolean
}

const EqBars = memo(({ color, paused }: { color: string, paused?: boolean }) => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 14, opacity: paused ? 0.55 : 1 }}>
      <View style={{ width: 2.5, height: 7, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: 2.5, height: 13, borderRadius: 1, backgroundColor: color }} />
      <View style={{ width: 2.5, height: 10, borderRadius: 1, backgroundColor: color }} />
    </View>
  )
})

export const SongRow = memo(({
  music,
  rank,
  showIndex = true,
  active,
  isPlaying,
  selectable,
  selected,
  onPress,
  onLongPress,
  onMore,
  moreIcon = 'dots-vertical',
  showCover = true,
  showDuration = true,
  subtitle,
  right,
  style,
  compact,
}: SongRowProps) => {
  const palette = useNextPalette()
  const song = viewSong(music)
  const label = rank ?? undefined
  const sub = subtitle ?? (song.album ? `${song.singer} · ${song.album}` : song.singer)

  return (
    <View style={[{
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 13,
      paddingVertical: compact ? 5 : 6,
      paddingHorizontal: 6,
      backgroundColor: selected ? palette.accentSoft : active ? palette.accentSoft : 'transparent',
      marginHorizontal: -6,
    }, style]}>
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={320}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}
      >
        {selectable
          ? (
              <View style={{ width: 22, alignItems: 'center', justifyContent: 'center' }}>
                <Icon
                  name={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={18}
                  color={selected ? palette.accent : palette.muted}
                />
              </View>
            )
          : showIndex
            ? (
                <View style={{ width: 22, alignItems: 'center', justifyContent: 'center' }}>
                  {active
                    ? <EqBars color={palette.accent} paused={!isPlaying} />
                    : (
                        <Text size={12} color={palette.muted} style={{ fontWeight: '700' }}>
                          {label ?? ''}
                        </Text>
                      )}
                </View>
              )
            : null}
        {showCover
          ? (
              <Cover
                title={song.name}
                url={song.pic}
                seed={song.id || song.name}
                size={compact ? 40 : 44}
                radius={12}
              />
            )
          : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            size={compact ? 13.5 : 14}
            color={active ? palette.accent : palette.text}
            style={{ fontWeight: '700' }}
            numberOfLines={1}
          >{song.name}</Text>
          <Text
            size={11.5}
            color={palette.muted}
            style={{ marginTop: 3 }}
            numberOfLines={1}
          >{sub}</Text>
        </View>
        {right}
        {showDuration && song.interval
          ? <Text size={11.5} color={palette.muted} style={{ marginLeft: 6, fontVariant: ['tabular-nums'] }}>{song.interval}</Text>
          : null}
      </TouchableOpacity>
      {onMore
        ? (
            <IconButton
              name={moreIcon}
              size={16}
              color={palette.muted}
              onPress={onMore}
              style={{ width: 32, height: 32, marginLeft: 2 }}
              hitSlop={4}
            />
          )
        : null}
    </View>
  )
})

SongRow.displayName = 'SongRow'

export const songRowHeight = 56

export const songRowSeparator = StyleSheet.hairlineWidth
