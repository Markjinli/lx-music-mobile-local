import { memo, useCallback, useMemo } from 'react'
import {
  ScrollView,
  Text as RNText,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useIsPlay, usePlayMusicInfo, usePlayerMusicInfo, useProgress, useStatusText } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { updateSetting } from '@/core/common'
import { playNext, playPrev } from '@/core/player/player'
import { MUSIC_TOGGLE_MODE } from '@/config/constant'
import { toast } from '@/utils/tools'
import { useLrcPlay, useLrcSet } from '@/plugins/lyric'
import { formatTime, normalizeSong } from '../utils'
import { ElderCover, ElderEmptyNote, ElderSlider } from './components'
import { ELDER_FONT_INFO, useElderTheme } from './theme'

export const ElderPlayerPage = memo(() => {
  const { palette, fs, lyricFont, preview } = useElderTheme()
  const lyricScale = ELDER_FONT_INFO[lyricFont].scale
  const { width } = useWindowDimensions()
  const playMusicInfo = usePlayMusicInfo()
  const musicInfo = usePlayerMusicInfo()
  const progress = useProgress()
  const isPlay = useIsPlay()
  const statusText = useStatusText()
  const playMethod = useSettingValue('player.togglePlayMethod')
  const current = playMusicInfo.musicInfo ? normalizeSong(playMusicInfo.musicInfo) : null
  const isSingleLoop = playMethod === MUSIC_TOGGLE_MODE.singleLoop
  const modeLabel = isSingleLoop ? '单曲循环' : '顺序播放'
  const modeIcon = isSingleLoop ? 'single-loop' : 'list-order'
  const title = musicInfo.name ? musicInfo.name : (current?.name ?? '')
  const singer = musicInfo.singer ? musicInfo.singer : (current?.singer ?? '')
  const album = musicInfo.album ? musicInfo.album : (current?.meta?.albumName ?? '')
  const picText = musicInfo.pic ?? current?.meta?.picUrl ?? ''
  const picUrl = picText === '' ? null : picText
  const loading = !isPlay && statusText !== '' && !statusText.includes('出错') && !statusText.includes('失败')
  const statusLabel = loading ? '正在加载' : isPlay ? '正在播放' : '已暂停'
  const coverSize = Math.min(width * 0.42, 156 - (preview - 2) * 24)
  const lyricLines = useLrcSet()
  const { line: activeLine } = useLrcPlay()
  const lyricWindow = useMemo(() => {
    if (!lyricLines.length) return []
    const active = activeLine < 0 ? 0 : Math.min(activeLine, lyricLines.length - 1)
    return Array.from({ length: preview + 2 }, (_, row) => {
      const offset = row - 1
      const index = active + offset
      const line = index >= 0 && index < lyricLines.length ? lyricLines[index] : null
      return {
        key: `${offset}_${index}_${line?.text ?? ''}`,
        offset,
        text: line?.text ?? '',
      }
    })
  }, [lyricLines, activeLine, preview])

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
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 6, paddingBottom: 8 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{
        alignItems: 'center',
        gap: 6,
        paddingTop: 2,
      }}>
        <ElderCover
          title={title}
          url={picUrl}
          placeholderIcon="album"
          seed={musicInfo.id ?? current.id ?? title}
          size={coverSize}
          radius={22}
          textSize={Math.round(fs(72))}
          style={{
            marginBottom: 4,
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
        {album
          ? (
              <RNText
                allowFontScaling={false}
                numberOfLines={1}
                style={{
                  fontSize: fs(17),
                  lineHeight: fs(17) * 1.35,
                  textAlign: 'center',
                  color: palette.muted,
                  maxWidth: '100%',
                }}
              >专辑：{album}</RNText>
            )
          : null}
        <View style={{
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: palette.accentSoft,
          borderWidth: 1,
          borderColor: palette.accent,
        }}>
          <RNText allowFontScaling={false} style={{ fontSize: fs(15), fontWeight: '700', color: palette.accent }}>
            {statusLabel}
          </RNText>
        </View>
      </View>

      <View style={{
        flex: 1,
        minHeight: Math.max(170, 20 + (44 + 30 * (preview + 1)) * lyricScale),
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 10,
      }}>
        {lyricLines.length
          ? lyricWindow.map(item => {
            const isCurrent = item.offset === 0
            const isPrev = item.offset === -1
            const fontSize = (isCurrent ? 28 : 20) * lyricScale
            return (
                <View
                  key={item.key}
                  style={{
                    width: '100%',
                    minHeight: (isCurrent ? 44 : 30) * lyricScale,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  {item.text
                    ? (
                        <RNText
                          allowFontScaling={false}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.7}
                          style={{
                            textAlign: 'center',
                            color: isCurrent ? palette.text : palette.text2,
                            fontSize,
                            lineHeight: fontSize * 1.3,
                            fontWeight: isCurrent ? '800' : '500',
                            opacity: isCurrent ? 1 : isPrev ? 0.45 : item.offset === 1 ? 0.82 : 0.62,
                          }}
                        >{item.text}</RNText>
                      )
                    : null}
                </View>
            )
          })
          : (
              <RNText allowFontScaling={false} style={{ fontSize: fs(20), color: palette.muted }}>
                暂无歌词
              </RNText>
            )}
      </View>

      <View style={{ paddingTop: 2 }}>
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
        alignItems: 'stretch',
        gap: 0,
        padding: 6,
        marginTop: 8,
        marginBottom: 2,
        borderRadius: 999,
        backgroundColor: palette.surface,
        borderWidth: 1.5,
        borderColor: palette.border,
      }}>
        <ControlButton
          icon="prevMusic"
          label="上一首"
          onPress={() => { void playPrev() }}
        />
        <ControlButton
          icon={modeIcon}
          label={modeLabel}
          accent
          onPress={handleToggleMode}
        />
        <ControlButton
          icon="nextMusic"
          label="下一首"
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
  accent,
  onPress,
}: {
  icon: 'prevMusic' | 'nextMusic' | 'single-loop' | 'list-order'
  label: string
  accent?: boolean
  onPress: () => void
}) => {
  const { palette, fs } = useElderTheme()
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: accent ? 1.3 : 1,
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingHorizontal: 4,
        borderRadius: 999,
        backgroundColor: accent ? palette.accent : 'transparent',
      }}
    >
      <Icon name={icon} size={23} color={accent ? palette.onAccent : palette.text} />
      <RNText
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          fontSize: fs(15.5),
          fontWeight: '700',
          lineHeight: fs(15.5) * 1.2,
          color: accent ? palette.onAccent : palette.text,
        }}
      >{label}</RNText>
    </TouchableOpacity>
  )
})

ControlButton.displayName = 'ControlButton'
