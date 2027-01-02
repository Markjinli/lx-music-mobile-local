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
  const { palette, fs } = useElderTheme()
  const isPlay = useIsPlay()
  const centerLabel = isPlay ? '暂停' : '播放'

  return (
    <View style={{ backgroundColor: palette.bg, paddingHorizontal: 12, paddingTop: 6 }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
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
              width: 76,
              height: 76,
              borderRadius: 38,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.buttonBg,
              borderWidth: view === 'player' ? 4 : 0,
              borderColor: view === 'player' ? palette.accentSoft : 'transparent',
              shadowColor: palette.buttonBg,
              shadowOpacity: 0.3,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            <Icon name={isPlay ? 'pause' : 'play'} size={36} color={palette.buttonText} />
          </TouchableOpacity>
          <RNText
            allowFontScaling={false}
            style={{
              marginTop: 4,
              fontSize: fs(16),
              fontWeight: view === 'player' ? '800' : '700',
              color: view === 'player' ? palette.accent : palette.text2,
              lineHeight: fs(16) * 1.15,
            }}
          >{centerLabel}</RNText>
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
