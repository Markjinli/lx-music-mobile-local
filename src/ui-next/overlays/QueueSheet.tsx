import { memo, useMemo } from 'react'
import { View } from 'react-native'
import { BottomSheet } from '../components/BottomSheet'
import { EmptyView, IconButton, SectionHead } from '../components/Basic'
import { SongRow } from '../components/SongRow'
import { useNextPalette } from '../theme'
import { useListSongs, useTempPlayList } from '../hooks'
import { usePlayInfo, usePlayMusicInfo, useIsPlay } from '@/store/player/hook'
import { useMyList } from '@/store/list/hook'
import { LIST_IDS } from '@/config/constant'
import { playList } from '@/core/player/player'
import { clearTempPlayeList, removeTempPlayList } from '@/core/player/tempPlayList'
import { confirmDialog, toast } from '@/utils/tools'
import Text from '@/components/common/Text'

export interface QueueSheetProps {
  visible: boolean
  onClose: () => void
}

export const QueueSheet = memo(({ visible, onClose }: QueueSheetProps) => {
  const palette = useNextPalette()
  const playInfo = usePlayInfo()
  const playMusicInfo = usePlayMusicInfo()
  const isPlay = useIsPlay()
  const myList = useMyList()
  const laterList = useTempPlayList()
  const { songs } = useListSongs(playInfo.playerListId)

  const contextName = useMemo(() => {
    if (playMusicInfo.isTempPlay) return '来自稍后播放'
    const id = playInfo.playerListId
    if (!id) return '播放列表'
    if (id === LIST_IDS.TEMP) return '临时列表'
    if (id === LIST_IDS.DEFAULT) return '试听列表'
    if (id === LIST_IDS.LOVE) return '我的收藏'
    return myList.find(l => l.id === id)?.name ?? '播放列表'
  }, [playMusicInfo.isTempPlay, playInfo.playerListId, myList])

  const currentMusic = playMusicInfo.musicInfo
  const upcoming = useMemo(() => {
    if (!playInfo.playerListId || playInfo.playerPlayIndex < 0) return []
    return songs.slice(playInfo.playerPlayIndex + 1)
  }, [songs, playInfo.playerListId, playInfo.playerPlayIndex])

  const handleClearLater = async() => {
    if (!laterList.length) return
    const confirm = await confirmDialog({
      message: `确定清空稍后播放队列中的 ${laterList.length} 首歌曲吗？`,
      cancelButtonText: global.i18n.t('cancel_button_text_2'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
    })
    if (!confirm) return
    clearTempPlayeList()
    toast('已清空稍后播放')
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="播放队列">
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 4,
        paddingTop: 4,
        paddingBottom: 2,
      }}>
        <IconButton name="album" size={15} color={palette.accent} />
        <Text size={12.5} color={palette.accent} style={{ fontWeight: '700' }} numberOfLines={1}>{contextName}</Text>
      </View>
      <SectionHead title="正在播放" subtitle={currentMusic ? '1 首' : '0 首'} style={{ marginTop: 10 }} />
      {currentMusic
        ? (
            <SongRow
              music={currentMusic}
              showIndex={false}
              active
              isPlaying={isPlay}
              onPress={onClose}
            />
          )
        : <EmptyView title="还没有正在播放的歌曲" style={{ paddingVertical: 16 }} />}

      <SectionHead title="即将播放" subtitle={`${upcoming.length} 首`} />
      {upcoming.length && playInfo.playerListId
        ? upcoming.map((music, index) => {
          const realIndex = playInfo.playerPlayIndex + 1 + index
          return (
              <SongRow
                key={`${music.id}_${realIndex}`}
                music={music}
                rank={realIndex + 1}
                onPress={() => {
                  void playList(playInfo.playerListId!, realIndex)
                  onClose()
                }}
              />
          )
        })
        : <EmptyView title="已经是列表最后一首" hint="播放完会按播放模式循环或停止。" style={{ paddingVertical: 16 }} />}

      <SectionHead
        title="稍后播放"
        subtitle={`${laterList.length} 首`}
        right={laterList.length
          ? (
              <Text
                size={12}
                color={palette.accent}
                style={{ fontWeight: '700' }}
                onPress={() => { void handleClearLater() }}
              >清空</Text>
            )
          : null}
      />
      {laterList.length
        ? laterList.map((item, index) => (
            <SongRow
              key={`${item.musicInfo.id}_${index}`}
              music={item.musicInfo}
              rank={index + 1}
              right={(
                <IconButton
                  name="close"
                  size={14}
                  color={palette.muted}
                  onPress={() => { removeTempPlayList(index) }}
                  style={{ width: 30, height: 30 }}
                />
              )}
            />
        ))
        : <EmptyView title="暂无稍后播放歌曲" hint="可在播放页点「稍后播放」加入。" style={{ paddingVertical: 16 }} />}
    </BottomSheet>
  )
})

QueueSheet.displayName = 'QueueSheet'
