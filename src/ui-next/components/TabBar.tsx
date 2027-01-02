import { memo } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { useNextPalette } from '../theme'
import { useIsPlay, useProgress } from '@/store/player/hook'
import type { NextTab } from '../types'
import type { IconName } from './Basic'

interface TabItemProps {
  id: NextTab
  label: string
  icon: IconName
  active: boolean
  onPress: () => void
}

const TabItem = memo(({ label, icon, active, onPress }: TabItemProps) => {
  const palette = useNextPalette()
  const color = active ? palette.accent : palette.muted
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 4, gap: 3 }}
    >
      <Icon name={icon} size={22} color={color} />
      <Text size={10.5} color={color} style={{ fontWeight: active ? '800' : '600' }}>{label}</Text>
    </TouchableOpacity>
  )
})

TabItem.displayName = 'TabItem'

export interface TabBarProps {
  tab: NextTab
  onChange: (tab: NextTab) => void
  onCenterPress: () => void
}

export const TabBar = memo(({ tab, onChange, onCenterPress }: TabBarProps) => {
  const palette = useNextPalette()
  const isPlay = useIsPlay()
  const progress = useProgress()
  const ratio = progress.maxPlayTime > 0
    ? Math.max(0, Math.min(1, progress.nowPlayTime / progress.maxPlayTime))
    : 0
  const ringProps = [
    ratio > 0,
    ratio > 0.25,
    ratio > 0.5,
    ratio > 0.75,
  ]

  return (
    <View style={{
      height: 68,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 4,
      paddingBottom: 6,
      paddingTop: 2,
    }}>
      <TabItem id="playlists" label="歌单" icon="album" active={tab === 'playlists'} onPress={() => { onChange('playlists') }} />
      <TabItem id="hot" label="热门" icon="leaderboard" active={tab === 'hot'} onPress={() => { onChange('hot') }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={onCenterPress}
          accessibilityLabel={isPlay ? '暂停并打开播放页' : '播放并打开播放页'}
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            borderWidth: 2,
            borderColor: palette.border,
            backgroundColor: palette.bg,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: palette.accent,
            shadowOpacity: 0.34,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 7 },
            elevation: 8,
          }}
        >
          <View style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            backgroundColor: palette.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icon name={isPlay ? 'pause' : 'play'} size={22} color={palette.onAccent} />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -2,
              left: -2,
              width: 58,
              height: 58,
              borderRadius: 29,
              borderWidth: 2,
              borderColor: 'transparent',
              borderTopColor: ringProps[0] ? palette.accent2 : 'transparent',
              borderRightColor: ringProps[1] ? palette.accent2 : 'transparent',
              borderBottomColor: ringProps[2] ? palette.accent2 : 'transparent',
              borderLeftColor: ringProps[3] ? palette.accent2 : 'transparent',
              transform: [{ rotate: '45deg' }],
            }}
          />
        </TouchableOpacity>
      </View>
      <TabItem id="search" label="搜索" icon="search-2" active={tab === 'search'} onPress={() => { onChange('search') }} />
      <TabItem id="me" label="我的" icon="menu" active={tab === 'me'} onPress={() => { onChange('me') }} />
    </View>
  )
})

TabBar.displayName = 'TabBar'
