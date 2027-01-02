import { memo } from 'react'
import { View } from 'react-native'
import Text from '@/components/common/Text'
import {
  clearMusicUrl,
  handleDislikeMusic,
  handleShowMusicSourceDetail,
} from '@/components/OnlineList/listAction'
import settingState from '@/store/setting/state'
import { shareMusic } from '@/utils/tools'
import { BottomSheet } from './BottomSheet'
import { Card, Divider, MenuRow } from './Basic'
import { useNextPalette } from '../theme'
import { useLoveSongs } from '../hooks'
import { addLater, toggleLove } from '../actions'
import { viewSong, type AnyMusic } from '../utils'

export interface SongMenuSheetProps {
  music: AnyMusic | null
  listId?: string | null
  onClose: () => void
  onAddToPlaylist?: (song: LX.Music.MusicInfo) => void
  onRemove?: () => void
  removeLabel?: string
  onPlay?: () => void
  playLabel?: string
}

export const SongMenuSheet = memo(({
  music,
  listId,
  onClose,
  onAddToPlaylist,
  onRemove,
  removeLabel = '从歌单移除',
  onPlay,
  playLabel = '播放',
}: SongMenuSheetProps) => {
  const palette = useNextPalette()
  const { songs: lovedSongs } = useLoveSongs()
  const song = music ? viewSong(music) : null
  const normalized = song?.song
  const loved = !!normalized && lovedSongs.some(m => m.id === normalized.id)
  const isOnline = !!normalized && normalized.source !== 'local'

  const handleLater = () => {
    if (!normalized) return
    addLater([normalized], listId ?? null)
    onClose()
  }

  const handleLove = () => {
    if (!normalized) return
    void toggleLove(normalized)
    onClose()
  }

  const handleAdd = () => {
    if (!normalized) return
    onClose()
    onAddToPlaylist?.(normalized)
  }

  const handleShare = () => {
    if (!song) return
    shareMusic(
      settingState.setting['common.shareType'],
      settingState.setting['download.fileName'],
      song.song,
    )
    onClose()
  }

  const handleSourceDetail = () => {
    if (!song || !isOnline) return
    void handleShowMusicSourceDetail(song.song as LX.Music.MusicInfoOnline)
    onClose()
  }

  const handleClearCache = () => {
    if (!song || !isOnline) return
    void clearMusicUrl(song.song as LX.Music.MusicInfoOnline)
    onClose()
  }

  const handleDislike = () => {
    if (!song || !isOnline) return
    void handleDislikeMusic(song.song as LX.Music.MusicInfoOnline)
    onClose()
  }

  const handleRemove = () => {
    onClose()
    onRemove?.()
  }

  return (
    <BottomSheet visible={!!music} onClose={onClose} title="歌曲操作">
      {song
        ? (
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 2,
              paddingTop: 2,
              paddingBottom: 10,
            }}>
              <Text size={14} color={palette.text} style={{ fontWeight: '700', flexShrink: 1 }} numberOfLines={1}>{song.name}</Text>
              <Text size={12} color={palette.muted} style={{ flexShrink: 1 }} numberOfLines={1}>{song.singer}</Text>
            </View>
          )
        : null}
      <Card>
        {onPlay
          ? (
              <>
                <MenuRow icon="play" title={playLabel} onPress={() => { onClose(); onPlay() }} />
                <Divider />
              </>
            )
          : null}
        <MenuRow icon="music_time" title="稍后播放" subtitle="加入优先级最高的临时队列" onPress={handleLater} />
        <Divider />
        <MenuRow
          icon="love"
          title={loved ? '取消收藏' : '收藏到我的收藏'}
          iconColor={loved ? '#ff5c8a' : undefined}
          onPress={handleLove}
        />
        {onAddToPlaylist
          ? (
              <>
                <Divider />
                <MenuRow icon="add-music" title="加入歌单" onPress={handleAdd} />
              </>
            )
          : null}
        {isOnline
          ? (
              <>
                <Divider />
                <MenuRow icon="share" title="分享歌曲" onPress={handleShare} />
                <Divider />
                <MenuRow icon="help" title="音乐来源详情" onPress={handleSourceDetail} />
                <Divider />
                <MenuRow icon="eraser" title="清理播放缓存" onPress={handleClearCache} />
                <Divider />
                <MenuRow icon="remove" title="不喜欢这首歌曲" onPress={handleDislike} />
              </>
            )
          : null}
        {onRemove
          ? (
              <>
                <Divider />
                <MenuRow icon="remove" title={removeLabel} iconColor={palette.danger} onPress={handleRemove} />
              </>
            )
          : null}
      </Card>
      <View style={{ height: 8 }} />
    </BottomSheet>
  )
})

SongMenuSheet.displayName = 'SongMenuSheet'
