import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  AppState,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import ProgressBar from '@/components/player/ProgressBar'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { Cover } from '../components/Cover'
import { EmptyView, IconButton, RoundButton, type IconName } from '../components/Basic'
import { useNextPalette } from '../theme'
import { coverPairFor } from '../utils'
import { usePlayerMusicInfo, usePlayMusicInfo, useIsPlay, useProgress, usePlayInfo } from '@/store/player/hook'
import { useStatusbarHeight } from '@/store/common/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useMyList } from '@/store/list/hook'
import { useBufferProgress } from '@/plugins/player'
import { useLrcSet, useLrcPlay } from '@/plugins/lyric'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { updateSetting } from '@/core/common'
import { LIST_IDS, MUSIC_TOGGLE_MODE, MUSIC_TOGGLE_MODE_LIST } from '@/config/constant'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import { useI18n } from '@/lang'
import { toast } from '@/utils/tools'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import { toggleLove } from '../actions'
import { useLoveSongs } from '../hooks'

export interface PlayerOverlayProps {
  onClose: () => void
  onOpenQueue: () => void
  onOpenMore: () => void
}

const MODE_META: Record<typeof MUSIC_TOGGLE_MODE[keyof typeof MUSIC_TOGGLE_MODE], { icon: IconName, labelKey: 'play_list_loop' | 'play_list_random' | 'play_list_order' | 'play_single_loop' | 'play_single' }> = {
  [MUSIC_TOGGLE_MODE.listLoop]: { icon: 'list-loop', labelKey: 'play_list_loop' },
  [MUSIC_TOGGLE_MODE.random]: { icon: 'list-random', labelKey: 'play_list_random' },
  [MUSIC_TOGGLE_MODE.list]: { icon: 'list-order', labelKey: 'play_list_order' },
  [MUSIC_TOGGLE_MODE.singleLoop]: { icon: 'single-loop', labelKey: 'play_single_loop' },
  [MUSIC_TOGGLE_MODE.none]: { icon: 'single', labelKey: 'play_single' },
}

const pickText = (...values: Array<string | null | undefined>): string => {
  for (const value of values) {
    if (value != null && value !== '') return value
  }
  return ''
}

export const PlayerOverlay = memo(({ onClose, onOpenQueue, onOpenMore }: PlayerOverlayProps) => {
  const palette = useNextPalette()
  const { width, height } = useWindowDimensions()
  const statusbarHeight = useStatusbarHeight()
  const t = useI18n()
  const musicInfo = usePlayerMusicInfo()
  const playMusicInfo = usePlayMusicInfo()
  const playInfo = usePlayInfo()
  const isPlay = useIsPlay()
  const progress = useProgress()
  const buffered = useBufferProgress()
  const playMethod = useSettingValue('player.togglePlayMethod')
  const myList = useMyList()
  const { songs: lovedSongs } = useLoveSongs()
  const lyricLines = useLrcSet()
  const { line: activeLine } = useLrcPlay()
  const [showLyrics, setShowLyrics] = useState(false)
  const addModalRef = useRef<MusicAddModalType>(null)
  const current = playMusicInfo.musicInfo
  const song = current && 'progress' in current ? current.metadata.musicInfo : current
  const title = pickText(musicInfo.name, song?.name)
  const singer = pickText(musicInfo.singer, song?.singer)
  const album = pickText(musicInfo.album, song?.meta?.albumName)
  const picText = pickText(musicInfo.pic, song?.meta?.picUrl)
  const picUrl = picText === '' ? null : picText
  const pair = coverPairFor(musicInfo.id ?? musicInfo.name ?? '')
  const artSize = Math.min(width - 76, height * 0.32, 300)
  const isLoved = !!song && lovedSongs.some(m => m.id === song.id)
  const mode = MODE_META[playMethod as keyof typeof MODE_META] ?? MODE_META[MUSIC_TOGGLE_MODE.listLoop]
  const ratio = progress.maxPlayTime
    ? Math.max(0, Math.min(1, progress.nowPlayTime / progress.maxPlayTime))
    : 0

  useEffect(() => {
    screenkeepAwake()
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') screenkeepAwake()
      else screenUnkeepAwake()
    })
    return () => {
      subscription.remove()
      screenUnkeepAwake()
    }
  }, [])

  const contextLabel = useMemo(() => {
    if (!current) return '正在播放'
    if (playMusicInfo.isTempPlay) return '来自稍后播放'
    const listId = playInfo.playerListId
    if (!listId) return '正在播放'
    if (listId === LIST_IDS.TEMP) return '临时列表'
    if (listId === LIST_IDS.DEFAULT) return '试听列表'
    if (listId === LIST_IDS.LOVE) return '我的收藏'
    return myList.find(l => l.id === listId)?.name ?? '正在播放'
  }, [current, playMusicInfo.isTempPlay, playInfo.playerListId, myList])

  const handleToggleLove = () => {
    if (!song) return
    void toggleLove(song)
  }

  const handleLater = () => {
    if (!current) return
    addTempPlayList([{ musicInfo: current, listId: playMusicInfo.listId ?? null }])
    toast('已加入稍后播放')
  }

  const handleAdd = () => {
    if (!song) return
    addModalRef.current?.show({
      musicInfo: song,
      listId: playMusicInfo.listId ?? '',
      isMove: false,
    })
  }

  const handleComment = () => {
    if (!song) return
    if (song.source === 'local') {
      toast('本地歌曲暂不支持评论')
      return
    }
    navigations.pushCommentScreen(commonState.componentIds.home!)
  }

  const handleCycleMode = () => {
    let index = MUSIC_TOGGLE_MODE_LIST.indexOf(playMethod as typeof MUSIC_TOGGLE_MODE_LIST[number])
    if (++index >= MUSIC_TOGGLE_MODE_LIST.length) index = 0
    const next = MUSIC_TOGGLE_MODE_LIST[index]
    updateSetting({ 'player.togglePlayMethod': next })
    toast(t(MODE_META[next].labelKey))
  }

  const visibleLyrics = useMemo(() => {
    if (!lyricLines.length) return []
    const active = activeLine < 0 ? 0 : Math.min(activeLine, lyricLines.length - 1)
    const start = Math.max(0, active - 3)
    const end = Math.min(lyricLines.length, active + 4)
    return lyricLines.slice(start, end).map((item, offset) => ({
      ...item,
      index: start + offset,
      active: start + offset === activeLine,
    }))
  }, [lyricLines, activeLine])

  if (!current) {
    return (
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: palette.bg, zIndex: 60 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50, marginTop: statusbarHeight, paddingHorizontal: 14 }}>
          <RoundButton name="chevron-left" rotate="-90deg" onPress={onClose} />
          <Text size={12} color={palette.text2} style={{ fontWeight: '700' }}>正在播放</Text>
          <View style={{ width: 40 }} />
        </View>
        <EmptyView icon="album" title="还没有正在播放的歌曲" hint="去搜索或歌单里挑一首歌吧" style={{ flex: 1 }} />
      </View>
    )
  }

  return (
    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: palette.bg, overflow: 'hidden', zIndex: 60 }]}>
      <View style={{ position: 'absolute', top: -180, right: -140, width: 420, height: 420, borderRadius: 210, backgroundColor: pair[1], opacity: 0.24 }} />
      <View style={{ position: 'absolute', top: -120, left: -170, width: 360, height: 360, borderRadius: 180, backgroundColor: pair[0], opacity: 0.18 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.6, backgroundColor: palette.bg, opacity: 0.72 }} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: statusbarHeight, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <RoundButton name="chevron-left" rotate="-90deg" onPress={onClose} />
          <Text size={11.5} color={palette.text2} style={{ fontWeight: '700', flex: 1, textAlign: 'center', paddingHorizontal: 8 }} numberOfLines={1}>{contextLabel}</Text>
          <RoundButton name="dots-vertical" rotate="90deg" onPress={onOpenMore} />
        </View>

        <View style={{ flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 }}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => { setShowLyrics(v => !v) }}
            style={{ width: '100%', alignItems: 'center', justifyContent: 'center' }}
          >
            {showLyrics
              ? (
                  <View style={{ width: '100%', minHeight: Math.max(140, artSize * 0.72), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                    {visibleLyrics.length
                      ? visibleLyrics.map(item => (
                          <View key={`${item.index}_${item.text}`} style={{ width: '100%', paddingVertical: 7, alignItems: 'center' }}>
                            <Text
                              size={item.active ? 18 : 14}
                              color={item.active ? palette.text : palette.muted}
                              style={{
                                textAlign: 'center',
                                fontWeight: item.active ? '800' : '500',
                                opacity: item.active ? 1 : 0.72,
                                lineHeight: item.active ? 26 : 21,
                              }}
                            >{item.text || '···'}</Text>
                            {item.active && item.extendedLyrics?.length
                              ? item.extendedLyrics.map((text, idx) => (
                                  <Text key={idx} size={12.5} color={palette.text2} style={{ textAlign: 'center', marginTop: 4 }}>{text}</Text>
                              ))
                              : null}
                          </View>
                      ))
                      : <Text size={14} color={palette.muted}>暂无歌词</Text>}
                  </View>
                )
              : (
                  <Cover
                    title={title}
                    url={picUrl}
                    seed={musicInfo.id ?? musicInfo.name}
                    size={artSize}
                    radius={28}
                    style={{
                      shadowColor: '#000',
                      shadowOpacity: 0.42,
                      shadowRadius: 26,
                      shadowOffset: { width: 0, height: 16 },
                      elevation: 12,
                    }}
                  />
                )}
          </TouchableOpacity>
        </View>
        <Text size={10.5} color={palette.muted} style={{ textAlign: 'center', marginTop: 2 }}>
          {showLyrics ? '轻点歌词返回封面' : '轻点封面显示歌词'}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text size={20} color={palette.text} style={{ fontWeight: '800', letterSpacing: -0.2 }} numberOfLines={1}>
              {title}
            </Text>
            <Text size={12.5} color={palette.muted} style={{ marginTop: 3 }} numberOfLines={1}>
              {[singer, album].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <IconButton
            name="love"
            size={24}
            color={isLoved ? '#ff5c8a' : palette.text2}
            onPress={handleToggleLove}
            style={{ width: 42, height: 42 }}
          />
        </View>

        <View style={{ marginTop: 10 }}>
          <ProgressBar progress={ratio} duration={progress.maxPlayTime} buffered={buffered} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -2 }}>
            <Text size={11} color={palette.muted}>{progress.nowPlayTimeStr}</Text>
            <Text size={11} color={palette.muted}>{progress.maxPlayTimeStr}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34, marginTop: 8, paddingVertical: 6 }}>
          <IconButton name="prevMusic" size={28} color={palette.text} onPress={() => { void playPrev() }} />
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={togglePlay}
            style={{
              width: 66,
              height: 66,
              borderRadius: 33,
              backgroundColor: palette.accent,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: palette.accent,
              shadowOpacity: 0.38,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 9,
            }}
          >
            <Icon name={isPlay ? 'pause' : 'play'} size={30} color={palette.onAccent} />
          </TouchableOpacity>
          <IconButton name="nextMusic" size={28} color={palette.text} onPress={() => { void playNext() }} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 8, paddingHorizontal: 2 }}>
          <PlayerAction icon="music_time" label="稍后播放" onPress={handleLater} />
          <PlayerAction icon="add-music" label="加入歌单" onPress={handleAdd} />
          <PlayerAction icon={mode.icon} label={t(mode.labelKey)} onPress={handleCycleMode} />
          <PlayerAction icon="comment" label="评论" onPress={handleComment} />
          <PlayerAction icon="list-order" label="队列" onPress={onOpenQueue} />
        </View>
      </ScrollView>
      <MusicAddModal ref={addModalRef} />
    </View>
  )
})

PlayerOverlay.displayName = 'PlayerOverlay'

const PlayerAction = memo(({ icon, label, onPress }: { icon: IconName, label: string, onPress: () => void }) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 4 }}>
      <Icon name={icon} size={20} color={palette.text2} />
      <Text size={10.5} color={palette.muted} style={{ fontWeight: '600' }} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  )
})

PlayerAction.displayName = 'PlayerAction'
