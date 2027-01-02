import { memo, useCallback, useState } from 'react'
import { View } from 'react-native'
import { useStatusbarHeight } from '@/store/common/hook'
import StatusBar from '@/components/common/StatusBar'
import SizeView from '@/components/SizeView'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { togglePlay } from '@/core/player/player'
import { useNextPalette } from './theme'
import { MiniPlayer } from './components/MiniPlayer'
import { TabBar } from './components/TabBar'
import { PlayerOverlay } from './overlays/PlayerOverlay'
import { QueueSheet } from './overlays/QueueSheet'
import { MoreSheet } from './overlays/MoreSheet'
import { SubPageOverlay } from './overlays/SubPageOverlay'
import { PlaylistScreen } from './screens/PlaylistScreen'
import { HotScreen } from './screens/HotScreen'
import { SearchScreen } from './screens/SearchScreen'
import { MineScreen } from './screens/MineScreen'
import type { NextTab, SubPageKey } from './types'

export const NextHome = memo(() => {
  const palette = useNextPalette()
  const statusbarHeight = useStatusbarHeight()
  const [tab, setTab] = useState<NextTab>('playlists')
  const [subPage, setSubPage] = useState<SubPageKey | null>(null)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [queueOpen, setQueueOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  const closeSubPage = useCallback(() => { setSubPage(null) }, [])
  const openSubPage = useCallback((key: SubPageKey) => { setSubPage(key) }, [])
  const closePlayer = useCallback(() => { setPlayerOpen(false) }, [])
  const openQueue = useCallback(() => { setQueueOpen(true) }, [])
  const closeQueue = useCallback(() => { setQueueOpen(false) }, [])
  const openMore = useCallback(() => { setMoreOpen(true) }, [])
  const closeMore = useCallback(() => { setMoreOpen(false) }, [])

  const handleChangeTab = useCallback((next: NextTab) => {
    setSubPage(null)
    setTab(next)
  }, [])

  const handleCenterPress = useCallback(() => {
    togglePlay()
    setPlayerOpen(true)
  }, [])

  useBackHandler(useCallback(() => {
    if (playerOpen) {
      setPlayerOpen(false)
      return true
    }
    if (subPage) {
      setSubPage(null)
      return true
    }
    return false
  }, [playerOpen, subPage]))

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <SizeView />
      <StatusBar />
      <View style={{ flex: 1, paddingTop: statusbarHeight }}>
        <View style={{ flex: 1 }}>
          {tab === 'playlists' ? <PlaylistScreen onOpenSub={openSubPage} /> : null}
          {tab === 'hot' ? <HotScreen /> : null}
          {tab === 'search' ? <SearchScreen /> : null}
          {tab === 'me' ? <MineScreen onOpenSub={openSubPage} /> : null}
        </View>
        <View style={{ backgroundColor: palette.bg, paddingTop: 4 }}>
          <MiniPlayer onOpen={() => { setPlayerOpen(true) }} onOpenQueue={openQueue} />
          <TabBar tab={tab} onChange={handleChangeTab} onCenterPress={handleCenterPress} />
        </View>
      </View>

      {subPage ? <SubPageOverlay page={subPage} onClose={closeSubPage} /> : null}
      {playerOpen ? <PlayerOverlay onClose={closePlayer} onOpenQueue={openQueue} onOpenMore={openMore} /> : null}
      <QueueSheet visible={queueOpen} onClose={closeQueue} />
      <MoreSheet visible={moreOpen} onClose={closeMore} />
    </View>
  )
})

NextHome.displayName = 'NextHome'
