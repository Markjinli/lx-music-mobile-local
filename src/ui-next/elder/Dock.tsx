import { memo } from 'react'
import { Text as RNText, TouchableOpacity, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useIsPlay } from '@/store/player/hook'
import { useElderTheme } from './theme'
import type { ElderView } from './types'

export interface ElderDockProps {
  view: ElderView
  onChangeView: (view: ElderView) => void
  onCenterPress: () => void
}

export const ElderDock = memo(({ view, onChangeView, onCenterPress }: ElderDockProps) => {
  const { palette } = useElderTheme()
  const isPlay = useIsPlay()
  const centerLabel = isPlay ? '暂停' : '播放'

  return (
    <View style={{ backgroundColor: palette.bg, paddingHorizontal: 12, paddingTop: 6 }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 6,
        paddingBottom: 10,
      }}>
        <DockTab
          label="歌单"
          icon="list-order"
          active={view === 'history'}
          onPress={() => { onChangeView('history') }}
        />
        <View style={{ width: 100, alignItems: 'center' }}>
          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityLabel={view === 'player' ? centerLabel : `${centerLabel}并进入播放页`}
            onPress={onCenterPress}
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.accent,
              shadowColor: '#000',
              shadowOpacity: 0.25,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            <DockPlayIcon playing={isPlay} color={palette.onAccent} />
          </TouchableOpacity>
        </View>
        <DockTab
          label="搜索"
          icon="search-2"
          active={view === 'search'}
          onPress={() => { onChangeView('search') }}
        />
      </View>
    </View>
  )
})

ElderDock.displayName = 'ElderDock'

const DockPlayIcon = memo(({ playing, color }: { playing: boolean, color: string }) => {
  if (playing) {
    return (
      <View style={{
        width: 28,
        height: 28,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3.5,
      }}>
        <View style={{ width: 5, height: 17, borderRadius: 2, backgroundColor: color }} />
        <View style={{ width: 5, height: 17, borderRadius: 2, backgroundColor: color }} />
      </View>
    )
  }
  return (
    <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        width: 0,
        height: 0,
        marginLeft: 3,
        borderTopWidth: 10,
        borderBottomWidth: 10,
        borderLeftWidth: 17,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderLeftColor: color,
      }} />
    </View>
  )
})

DockPlayIcon.displayName = 'DockPlayIcon'

const DockTab = memo(({
  label,
  icon,
  active,
  onPress,
}: {
  label: string
  icon: 'list-order' | 'search-2'
  active: boolean
  onPress: () => void
}) => {
  const { palette, fs } = useElderTheme()
  const color = active ? palette.accent : palette.tabText
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: 1,
        maxWidth: 120,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingTop: 11,
        paddingBottom: 8,
        paddingHorizontal: 6,
        borderRadius: 20,
        backgroundColor: active ? palette.accentSoft : 'transparent',
      }}
    >
      <Icon name={icon} size={31} color={color} />
      <RNText
        allowFontScaling={false}
        style={{ fontSize: fs(19), fontWeight: '700', color }}
      >{label}</RNText>
    </TouchableOpacity>
  )
})

DockTab.displayName = 'DockTab'
