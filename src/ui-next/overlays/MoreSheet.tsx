import { memo, useRef } from 'react'
import { View } from 'react-native'
import Text from '@/components/common/Text'
import DesktopLyricEnable, { type DesktopLyricEnableType } from '@/components/DesktopLyricEnable'
import TimeoutExitEditModal, { useTimeInfo, type TimeoutExitEditModalType } from '@/components/TimeoutExitEditModal'
import SettingPopup, { type SettingPopupType } from '@/screens/PlayDetail/components/SettingPopup'
import { clearMusicUrl, handleShowMusicSourceDetail } from '@/components/OnlineList/listAction'
import { useTimeoutExitTimeInfo } from '@/core/player/timeoutExit'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { usePlayMusicInfo } from '@/store/player/hook'
import settingState from '@/store/setting/state'
import { shareMusic, toast } from '@/utils/tools'
import { BottomSheet } from '../components/BottomSheet'
import { Card, Divider, MenuRow } from '../components/Basic'
import { useNextPalette } from '../theme'

export interface MoreSheetProps {
  visible: boolean
  onClose: () => void
}

const QUALITY_LIST: LX.Quality[] = ['128k', '320k', 'flac']

export const MoreSheet = memo(({ visible, onClose }: MoreSheetProps) => {
  const palette = useNextPalette()
  const playMusicInfo = usePlayMusicInfo()
  const desktopLyricEnabled = useSettingValue('desktopLyric.enable')
  const quality = useSettingValue('player.playQuality')
  const desktopLyricRef = useRef<DesktopLyricEnableType>(null)
  const timerModalRef = useRef<TimeoutExitEditModalType>(null)
  const settingPopupRef = useRef<SettingPopupType>(null)
  const timeInfo = useTimeInfo()
  const timerInfo = useTimeoutExitTimeInfo()

  const current = playMusicInfo.musicInfo
  const song = current && 'progress' in current ? current.metadata.musicInfo : current
  const isOnline = !!song && song.source !== 'local'
  const timerLabel = timerInfo.time < 0 ? '关闭' : '已开启'

  const handleToggleLyric = () => {
    desktopLyricRef.current?.setEnabled(!desktopLyricEnabled)
  }

  const handleOpenTimer = () => {
    onClose()
    requestAnimationFrame(() => {
      timerModalRef.current?.show()
    })
  }

  const handleOpenSettings = () => {
    onClose()
    requestAnimationFrame(() => {
      settingPopupRef.current?.show()
    })
  }

  const handleCycleQuality = () => {
    const index = QUALITY_LIST.indexOf(quality as LX.Quality)
    const next = QUALITY_LIST[(index + 1) % QUALITY_LIST.length]
    updateSetting({ 'player.playQuality': next })
    toast(`音质已设置为 ${next}`)
  }

  const handleShare = () => {
    if (!song) return
    shareMusic(settingState.setting['common.shareType'], settingState.setting['download.fileName'], song)
    onClose()
  }

  const handleSourceDetail = () => {
    if (!song || !isOnline) {
      toast('本地歌曲暂无来源详情')
      return
    }
    void handleShowMusicSourceDetail(song as LX.Music.MusicInfoOnline)
    onClose()
  }

  const handleClearCache = () => {
    if (!song || !isOnline) {
      toast('本地歌曲无需清理缓存')
      return
    }
    void clearMusicUrl(song as LX.Music.MusicInfoOnline)
    onClose()
  }

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} title="更多">
        <Card>
          <MenuRow
            icon="lyric-on"
            title="桌面歌词"
            subtitle="在桌面悬浮显示歌词"
            iconColor={palette.accent}
            iconBg={palette.accentSoft}
            showArrow={false}
            onPress={handleToggleLyric}
            right={(
              <Text size={12} color={desktopLyricEnabled ? palette.accent : palette.muted} style={{ fontWeight: '700', marginRight: 4 }}>
                {desktopLyricEnabled ? '已开启' : '已关闭'}
              </Text>
            )}
          />
          <Divider />
          <MenuRow
            icon="music_time"
            title="睡眠定时"
            subtitle="到时间自动停止播放"
            onPress={handleOpenTimer}
            right={<Text size={12} color={palette.muted} style={{ marginRight: 4 }}>{timerLabel}</Text>}
          />
          <Divider />
          <MenuRow
            icon="playback-rate"
            title="播放音质"
            subtitle="在线歌曲请求音质"
            onPress={handleCycleQuality}
            right={<Text size={12} color={palette.muted} style={{ marginRight: 4 }}>{quality}</Text>}
          />
        </Card>

        <Card style={{ marginTop: 10 }}>
          <MenuRow
            icon="slider"
            title="播放器设置"
            subtitle="音量、倍速、歌词字号与对齐"
            onPress={handleOpenSettings}
          />
          <Divider />
          <MenuRow icon="share" title="分享歌曲" onPress={handleShare} />
          <Divider />
          <MenuRow icon="help" title="音乐来源详情" onPress={handleSourceDetail} />
          <Divider />
          <MenuRow icon="eraser" title="清理播放缓存" onPress={handleClearCache} />
        </Card>
        <View style={{ height: 12 }} />
      </BottomSheet>
      <DesktopLyricEnable ref={desktopLyricRef} />
      <TimeoutExitEditModal ref={timerModalRef} timeInfo={timeInfo} />
      <SettingPopup ref={settingPopupRef} direction="vertical" />
    </>
  )
})

MoreSheet.displayName = 'MoreSheet'
