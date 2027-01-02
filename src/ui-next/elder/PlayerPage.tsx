import { memo, useCallback } from 'react'
import {
  ScrollView,
  Text as RNText,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import { usePlayMusicInfo, usePlayerMusicInfo, useProgress } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { playNext, playPrev } from '@/core/player/player'
import { MUSIC_TOGGLE_MODE } from '@/config/constant'
import { toast } from '@/utils/tools'
import { formatTime, normalizeSong } from '../utils'
import { ElderCover, ElderEmptyNote, ElderSlider } from './components'
import { useElderTheme } from './theme'

export const ElderPlayerPage = memo(() => {
  const { palette, fs } = useElderTheme()
  const { width } = useWindowDimensions()
  const playMusicInfo = usePlayMusicInfo()
  const musicInfo = usePlayerMusicInfo()
  const progress = useProgress()
  const playMethod = useSettingValue('player.togglePlayMethod')
  const current = playMusicInfo.musicInfo ? normalizeSong(playMusicInfo.musicInfo) : null
  const isSingleLoop = playMethod === MUSIC_TOGGLE_MODE.singleLoop
  const modeLabel = isSingleLoop ? '单曲循环' : '顺序播放'
  const modeIcon = isSingleLoop ? 'single-loop' : 'list-order'
  const title = musicInfo.name ? musicInfo.name : (current?.name ?? '')
  const singer = musicInfo.singer ? musicInfo.singer : (current?.singer ?? '')
  const coverSize = Math.min(width * 0.6, 224)

  const handleToggleMode = useCallback(() => {
    const next = isSingleLoop ? MUSIC_TOGGLE_MODE.listLoop : MUSIC_TOGGLE_MODE.singleLoop
    updateSetting({ 'player.togglePlayMethod': next })
    toast(next === MUSIC_TOGGLE_MODE.singleLoop ? '已切换为：单曲循环' : '已切换为：顺序播放')
  }, [isSingleLoop])

  if (!current) {
    return (
      <View style={{ flex: 1, paddingHorizontal: 22, paddingTop: 10, justifyContent: 'center' }}>
        <ElderEmptyNote text="还没有正在播放的歌曲，先回歌单选一首吧。" />
      </View>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 18 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{
        flex: 1,
        minHeight: 150,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingVertical: 6,
      }}>
        <ElderCover
          title={title}
          seed={musicInfo.id ?? current.id ?? title}
          size={coverSize}
          radius={30}
          textSize={Math.round(fs(90))}
          style={{
            marginBottom: 6,
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 22,
            shadowOffset: { width: 0, height: 16 },
            elevation: 10,
          }}
        />
        <RNText
          allowFontScaling={false}
          numberOfLines={2}
          style={{
            fontSize: fs(32),
            fontWeight: '800',
            lineHeight: fs(32) * 1.25,
            textAlign: 'center',
            color: palette.text,
            maxWidth: '100%',
          }}
        >{title}</RNText>
        <RNText
          allowFontScaling={false}
          numberOfLines={2}
          style={{
            fontSize: fs(22),
            lineHeight: fs(22) * 1.4,
            textAlign: 'center',
            color: palette.muted,
            maxWidth: '100%',
          }}
        >{singer || '未知歌手'}</RNText>
      </View>

      <View style={{ paddingTop: 6 }}>
        <ElderSlider value={progress.nowPlayTime} max={progress.maxPlayTime} />
        <View style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: -2,
        }}>
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(18), fontWeight: '600', color: palette.text2 }}
          >{formatTime(progress.nowPlayTime)}</RNText>
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(18), fontWeight: '600', color: palette.text2 }}
          >{formatTime(progress.maxPlayTime)}</RNText>
        </View>
      </View>

      <View style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: 24,
        paddingTop: 14,
      }}>
        <ControlButton
          icon="prevMusic"
          label="上一首"
          size={68}
          iconSize={34}
          onPress={() => { void playPrev() }}
        />
        <ControlButton
          icon={modeIcon}
          label={modeLabel}
          size={78}
          iconSize={36}
          accent
          onPress={handleToggleMode}
        />
        <ControlButton
          icon="nextMusic"
          label="下一首"
          size={68}
          iconSize={34}
          onPress={() => { void playNext() }}
        />
      </View>
    </ScrollView>
  )
})

ElderPlayerPage.displayName = 'ElderPlayerPage'

const ControlButton = memo(({
  icon,
  label,
  size,
  iconSize,
  accent,
  onPress,
}: {
  icon: 'prevMusic' | 'nextMusic' | 'single-loop' | 'list-order'
  label: string
  size: number
  iconSize: number
  accent?: boolean
  onPress: () => void
}) => {
  const { palette, fs } = useElderTheme()
  return (
    <View style={{ alignItems: 'center', gap: 8, minWidth: 84 }}>
      <TouchableOpacity
        activeOpacity={0.8}
        accessibilityLabel={label}
        onPress={onPress}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: accent ? palette.accentSoft : palette.surface,
          borderWidth: 2,
          borderColor: accent ? palette.accent : palette.border,
        }}
      >
        <Icon name={icon} size={iconSize} color={accent ? palette.accent : palette.text} />
      </TouchableOpacity>
      <RNText
        allowFontScaling={false}
        style={{ fontSize: fs(17), fontWeight: '700', color: palette.text2 }}
      >{label}</RNText>
    </View>
  )
})

ControlButton.displayName = 'ControlButton'
