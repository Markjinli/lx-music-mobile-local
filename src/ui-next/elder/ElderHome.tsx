import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { StatusBar as RNStatusBar, View } from 'react-native'
import { useStatusbarHeight } from '@/store/common/hook'
import SizeView from '@/components/SizeView'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useIsPlay, usePlayMusicInfo, useStatusText } from '@/store/player/hook'
import { togglePlay, playList } from '@/core/player/player'
import { setTempList } from '@/core/list'
import { LIST_IDS } from '@/config/constant'
import { toast } from '@/utils/tools'
import { normalizeSong } from '../utils'
import { useElderHistory } from './history'
import { useElderSearch } from './useElderSearch'
import { useElderSettings } from './useElderSettings'
import {
  ELDER_DARK,
  ELDER_FONT_INFO,
  ELDER_LIGHT,
  ElderThemeContext,
  useElderTheme,
  type ElderThemeValue,
} from './theme'
import { ElderDock } from './Dock'
import { ElderHistoryPage } from './HistoryPage'
import { ElderSearchPage } from './SearchPage'
import { ElderPlayerPage } from './PlayerPage'
import { ElderSettingsOverlay } from './SettingsOverlay'
import type { ElderSettingsPage, ElderView } from './types'

const playSongs = async(songs: LX.Music.MusicInfo[], index: number, tempId: string) => {
  if (!songs[index]) return
  try {
    await setTempList(tempId, songs as LX.Music.MusicInfoOnline[])
    void playList(LIST_IDS.TEMP, index)
  } catch (err) {
    console.log(err)
    toast('播放失败，请稍后重试')
  }
}

const ElderHomeInner = memo(() => {
  const { palette, dark } = useElderTheme()
  const statusbarHeight = useStatusbarHeight()
  const playMusicInfo = usePlayMusicInfo()
  const isPlay = useIsPlay()
  const statusText = useStatusText()
  const songLoading = !isPlay && statusText !== '' && !statusText.includes('出错') && !statusText.includes('失败')
  const searchScrollYRef = useRef(0)
  const currentSong = useMemo(() => {
    return playMusicInfo.musicInfo ? normalizeSong(playMusicInfo.musicInfo) : null
  }, [playMusicInfo.musicInfo])
  const history = useElderHistory(currentSong)
  const search = useElderSearch()
  const [view, setView] = useState<ElderView>('history')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsPage, setSettingsPage] = useState<ElderSettingsPage>('main')

  const handlePlayHistory = useCallback((song: LX.Music.MusicInfo) => {
    if (currentSong?.id === song.id) {
      togglePlay()
      return
    }
    const songs = history.flatSongs
    const index = songs.findIndex(item => item.id === song.id)
    if (index < 0) return
    void playSongs(songs, index, 'elder_history')
    toast(`正在播放：${song.name}`)
  }, [currentSong?.id, history.flatSongs])

  const handlePlaySearch = useCallback((index: number) => {
    const songs = search.results
    const target = songs[index]
    if (!target) return
    if (currentSong?.id === target.id) {
      togglePlay()
      return
    }
    void playSongs(songs, index, 'elder_search')
    toast(`正在播放：${target.name}`)
  }, [currentSong?.id, search.results])

  const handleCenterPress = useCallback(() => {
    if (view === 'player') {
      if (currentSong) togglePlay()
      else toast('还没有播放歌曲')
      return
    }
    if (!currentSong) {
      const songs = history.flatSongs
      if (songs.length) {
        void playSongs(songs, 0, 'elder_history')
        setView('player')
        return
      }
      toast('还没有播放歌曲，先去搜索一首吧')
      return
    }
    togglePlay()
    setView('player')
  }, [currentSong, history.flatSongs, view])

  const handleChangeView = useCallback((next: ElderView) => {
    if (next === 'player') return
    setView(next)
  }, [])

  const handleSearchScroll = useCallback((y: number) => {
    searchScrollYRef.current = y
  }, [])

  const handleOpenSettings = useCallback(() => {
    setSettingsPage('main')
    setSettingsOpen(true)
  }, [])

  const handleBack = useCallback(() => {
    if (settingsOpen) {
      if (settingsPage === 'detail') setSettingsPage('main')
      else setSettingsOpen(false)
      return true
    }
    if (view === 'player') {
      setView('history')
      return true
    }
    return false
  }, [settingsOpen, settingsPage, view])

  useBackHandler(handleBack)

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <SizeView />
      <RNStatusBar
        backgroundColor="rgba(0,0,0,0)"
        barStyle={dark ? 'light-content' : 'dark-content'}
        translucent={true}
      />
      <View style={{ flex: 1, paddingTop: statusbarHeight }}>
        <View style={{ flex: 1 }}>
          {view === 'history'
            ? (
                <ElderHistoryPage
                  sections={history.sections}
                  loaded={history.loaded}
                  currentId={currentSong?.id ?? null}
                  isPlay={isPlay}
                  songLoading={songLoading}
                  onRemove={history.remove}
                  onPlaySong={handlePlayHistory}
                />
              )
            : null}
          {view === 'search'
            ? (
                <ElderSearchPage
                  query={search.query}
                  ran={search.ran}
                  results={search.results}
                  resultsQuery={search.resultsQuery}
                  timings={search.timings}
                  loading={search.loading}
                  error={search.error}
                  currentId={currentSong?.id ?? null}
                  isPlay={isPlay}
                  songLoading={songLoading}
                  history={search.history}
                  onChangeQuery={search.changeQuery}
                  onRunSearch={(word) => { void search.runSearch(word) }}
                  onClear={search.clearSearch}
                  onRemoveHistory={search.removeHistory}
                  onClearHistory={search.clearHistory}
                  onPlaySong={handlePlaySearch}
                  onOpenSettings={handleOpenSettings}
                  initialScrollY={searchScrollYRef.current}
                  onScrollY={handleSearchScroll}
                />
              )
            : null}
          {view === 'player' ? <ElderPlayerPage /> : null}
        </View>
        <ElderDock view={view} onChangeView={handleChangeView} onCenterPress={handleCenterPress} />
      </View>

      {settingsOpen
        ? (
            <ElderSettingsOverlay
              page={settingsPage}
              onClose={() => { setSettingsOpen(false) }}
              onOpenDetail={() => { setSettingsPage('detail') }}
              onBackToMain={() => { setSettingsPage('main') }}
            />
          )
        : null}
    </View>
  )
})

ElderHomeInner.displayName = 'ElderHomeInner'

export const ElderHome = memo(() => {
  const settings = useElderSettings()
  const scale = ELDER_FONT_INFO[settings.fontMode].scale
  const themeValue = useMemo<ElderThemeValue>(() => ({
    palette: settings.dark ? ELDER_DARK : ELDER_LIGHT,
    scale,
    fs: (size: number) => size * scale,
    ...settings,
  }), [settings, scale])

  if (!settings.loaded) return <View style={{ flex: 1 }} />
  return (
    <ElderThemeContext.Provider value={themeValue}>
      <ElderHomeInner />
    </ElderThemeContext.Provider>
  )
})

ElderHome.displayName = 'ElderHome'
