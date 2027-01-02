import { memo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import Source from '@/screens/Home/Views/Setting/settings/Basic/Source'
import LocalMusic from '@/screens/Home/Views/Setting/settings/LocalMusic'
import Sync from '@/screens/Home/Views/Setting/settings/Sync'
import Backup from '@/screens/Home/Views/Setting/settings/Backup'
import Version from '@/screens/Home/Views/Setting/settings/Version'
import About from '@/screens/Home/Views/Setting/settings/About'
import SettingVerticalMain from '@/screens/Home/Views/Setting/Vertical/Main'
import { useNextPalette } from '../theme'
import { useStatusbarHeight } from '@/store/common/hook'
import { Card, EmptyView, IconButton, RoundButton } from '../components/Basic'
import { SongRow } from '../components/SongRow'
import { useTempPlayList } from '../hooks'
import { clearTempPlayeList, removeTempPlayList } from '@/core/player/tempPlayList'
import { confirmDialog, toast } from '@/utils/tools'
import type { SubPageKey } from '../types'

export interface SubPageOverlayProps {
  page: SubPageKey
  onClose: () => void
}

const TITLES: Record<SubPageKey, string> = {
  settings: '设置',
  sources: '音源管理',
  localManage: '本地音乐管理',
  sync: '数据同步',
  backup: '备份与恢复',
  update: '软件更新',
  about: '关于 M音乐',
  later: '稍后播放',
}

const LaterPage = memo(() => {
  const palette = useNextPalette()
  const laterList = useTempPlayList()

  const handleClear = async() => {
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

  if (!laterList.length) {
    return (
      <EmptyView
        icon="music_time"
        title="稍后播放队列是空的"
        hint="在播放页点「稍后播放」，或在歌曲多选里批量加入"
        style={{ paddingTop: 80 }}
      />
    )
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <Text size={12} color={palette.muted} style={{ lineHeight: 18, marginBottom: 10 }}>
        队列共 {laterList.length} 首，按「下一首」时会优先按顺序消耗。
      </Text>
      <Card>
        {laterList.map((item, index) => (
          <View key={`${item.musicInfo.id}_${index}`}>
            <SongRow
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
          </View>
        ))}
      </Card>
      <View style={{ marginTop: 14 }}>
        <Text
          size={13}
          color={palette.danger}
          style={{ textAlign: 'center', fontWeight: '700', paddingVertical: 10 }}
          onPress={() => { void handleClear() }}
        >清空稍后播放</Text>
      </View>
    </ScrollView>
  )
})

LaterPage.displayName = 'LaterPage'

export const SubPageOverlay = memo(({ page, onClose }: SubPageOverlayProps) => {
  const palette = useNextPalette()
  const statusbarHeight = useStatusbarHeight()

  const renderBody = () => {
    if (page === 'settings') return <SettingVerticalMain />
    if (page === 'later') return <LaterPage />
    let content = null
    if (page === 'sources') content = <Source />
    else if (page === 'localManage') content = <LocalMusic />
    else if (page === 'sync') content = <Sync />
    else if (page === 'backup') content = <Backup />
    else if (page === 'update') content = <Version />
    else if (page === 'about') content = <About />
    return (
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {content}
      </ScrollView>
    )
  }

  return (
    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: palette.bg, zIndex: 40, paddingTop: statusbarHeight }]}>
      <View style={{
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.border,
      }}>
        <RoundButton name="chevron-left" onPress={onClose} />
        <Text size={15} color={palette.text} style={{ fontWeight: '800', flex: 1, textAlign: 'center' }} numberOfLines={1}>
          {TITLES[page]}
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={{ flex: 1 }}>
        {renderBody()}
      </View>
    </View>
  )
})

SubPageOverlay.displayName = 'SubPageOverlay'
