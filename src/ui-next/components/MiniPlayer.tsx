import { memo } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Cover } from './Cover'
import { IconButton } from './Basic'
import { useNextPalette, cardShadow } from '../theme'
import { usePlayMusicInfo, usePlayerMusicInfo, useIsPlay, useProgress } from '@/store/player/hook'
import { togglePlay } from '@/core/player/player'
import { viewSong } from '../utils'

export interface MiniPlayerProps {
  onOpen: () => void
  onOpenQueue: () => void
}

export const MiniPlayer = memo(({ onOpen, onOpenQueue }: MiniPlayerProps) => {
  const palette = useNextPalette()
  const playMusicInfo = usePlayMusicInfo()
  const musicInfo = usePlayerMusicInfo()
  const isPlay = useIsPlay()
  const progress = useProgress()
  const current = playMusicInfo.musicInfo
  const song = current ? viewSong(current) : null
  const title = musicInfo.name !== '' ? musicInfo.name : song?.name ?? ''
  const singer = musicInfo.singer !== '' ? musicInfo.singer : song?.singer ?? ''
  const pic = musicInfo.pic ? musicInfo.pic : song?.pic ?? null
  const ratio = playMusicInfo.musicInfo && progress.maxPlayTime > 0
    ? Math.max(0, Math.min(1, progress.nowPlayTime / progress.maxPlayTime))
    : 0

  return (
    <View style={[{
      marginHorizontal: 10,
      marginBottom: 6,
      height: 58,
      borderRadius: 16,
      backgroundColor: palette.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
      overflow: 'hidden',
    }, cardShadow(palette.isDark)]}>
      {current
        ? (
            <View style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: 2,
              backgroundColor: palette.border,
            }}>
              <View style={{
                height: 2,
                width: `${ratio * 100}%`,
                backgroundColor: palette.accent,
                borderRadius: 2,
              }} />
            </View>
          )
        : null}
      {current
        ? (
            <>
              <TouchableOpacity
                activeOpacity={0.72}
                onPress={onOpen}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 8, paddingRight: 4, minWidth: 0 }}
              >
                <Cover title={title} url={pic} seed={musicInfo.id ?? title} size={42} radius={12} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text size={13.5} color={palette.text} style={{ fontWeight: '700' }} numberOfLines={1}>{title}</Text>
                  <Text size={11} color={palette.muted} style={{ marginTop: 2 }} numberOfLines={1}>{singer}</Text>
                </View>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 4 }}>
                <IconButton
                  name={isPlay ? 'pause' : 'play'}
                  size={20}
                  color={palette.text}
                  onPress={togglePlay}
                  style={{ width: 36, height: 36 }}
                />
                <IconButton
                  name="list-order"
                  size={19}
                  color={palette.muted}
                  onPress={onOpenQueue}
                  style={{ width: 36, height: 36 }}
                />
              </View>
            </>
          )
        : (
            <TouchableOpacity
              activeOpacity={0.72}
              onPress={onOpen}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, height: 58 }}
            >
              <View style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: palette.surface2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <IconButton name="album" size={20} color={palette.muted} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text size={13.5} color={palette.text} style={{ fontWeight: '700' }} numberOfLines={1}>还没有播放歌曲</Text>
                <Text size={11} color={palette.muted} style={{ marginTop: 2 }} numberOfLines={1}>去搜索或歌单里选一首歌吧</Text>
              </View>
            </TouchableOpacity>
          )}
    </View>
  )
})

MiniPlayer.displayName = 'MiniPlayer'
