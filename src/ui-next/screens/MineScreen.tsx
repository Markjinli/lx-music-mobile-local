import { memo, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import { Cover } from '../components/Cover'
import { BottomSheet } from '../components/BottomSheet'
import {
  Card,
  Divider,
  MenuRow,
  PageHeader,
  RoundButton,
  SectionHead,
} from '../components/Basic'
import { useNextPalette } from '../theme'
import { useMyList } from '@/store/list/hook'
import { useSettingValue } from '@/store/setting/hook'
import { useStatus, useUserApiList } from '@/store/userApi'
import { useTempPlayList, useListCounts } from '../hooks'
import { LIST_IDS } from '@/config/constant'
import { toast } from '@/utils/tools'
import { UI_MODE_OPTIONS, setUiMode, useUiMode } from '../uiMode'
import type { SubPageKey } from '../types'

export interface MineScreenProps {
  onOpenSub: (key: SubPageKey) => void
}

export const MineScreen = memo(({ onOpenSub }: MineScreenProps) => {
  const palette = useNextPalette()
  const lists = useMyList()
  const localListId = useSettingValue('localMusic.listId')
  const apiSource = useSettingValue('common.apiSource')
  const syncEnabled = useSettingValue('sync.enable')
  const userApiList = useUserApiList()
  const apiStatus = useStatus()
  const laterList = useTempPlayList()
  const counts = useListCounts([LIST_IDS.LOVE])
  const uiMode = useUiMode()
  const [styleOpen, setStyleOpen] = useState(false)
  const version = process.versions.app ?? ''

  const userLists = useMemo(() => {
    return lists.slice(2).filter(l => l.id !== localListId)
  }, [lists, localListId])

  const apiSourceName = useMemo(() => {
    if (!apiSource) return '未选择音源'
    return userApiList.find(api => api.id === apiSource)?.name ?? apiSource
  }, [apiSource, userApiList])

  const apiStatusLabel = useMemo(() => {
    if (!apiSource) return '未启用'
    if (apiStatus.status) return '状态正常'
    if (apiStatus.message === 'initing') return '初始化中'
    return '状态异常'
  }, [apiSource, apiStatus])

  const currentModeLabel = UI_MODE_OPTIONS.find(item => item.value === uiMode)?.label ?? '新版界面'

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      <PageHeader
        kicker="个人与设置"
        title="我的"
        right={(
          <RoundButton name="setting" onPress={() => { onOpenSub('settings') }} />
        )}
      />

      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 20,
        backgroundColor: palette.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: palette.border,
      }}>
        <Cover title="M" seed="M音乐" size={52} radius={16} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text size={17} color={palette.text} style={{ fontWeight: '800' }}>M音乐</Text>
          <Text size={11.5} color={palette.muted} style={{ marginTop: 3 }} numberOfLines={1}>
            {version ? `v${version} · ` : ''}本地增强版
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <StatBlock label="自建歌单" value={userLists.length} />
        <StatBlock label="我的收藏" value={counts[LIST_IDS.LOVE] ?? 0} />
        <StatBlock label="稍后播放" value={laterList.length} />
      </View>

      <Card style={{ marginTop: 14 }}>
        <MenuRow
          icon="playback-rate"
          title="当前音源"
          subtitle={`${apiSourceName} · ${apiStatusLabel}`}
          iconColor={apiSource ? palette.accent : palette.danger}
          iconBg={palette.accentSoft}
          onPress={() => { onOpenSub('sources') }}
        />
      </Card>

      <SectionHead title="播放" />
      <Card>
        <MenuRow
          icon="music_time"
          title="稍后播放"
          subtitle="优先级最高的临时队列"
          iconColor={palette.accent}
          iconBg={palette.accentSoft}
          right={<Text size={12} color={palette.muted} style={{ marginRight: 4 }}>{laterList.length}</Text>}
          onPress={() => { onOpenSub('later') }}
        />
      </Card>

      <SectionHead title="音乐库" />
      <Card>
        <MenuRow
          icon="sd-card"
          title="本地音乐管理"
          subtitle="选择文件夹、扫描并读取标签"
          onPress={() => { onOpenSub('localManage') }}
        />
        <Divider />
        <MenuRow
          icon="list-loop"
          title="数据同步"
          subtitle={syncEnabled ? '同步已启用' : '连接自建同步服务'}
          onPress={() => { onOpenSub('sync') }}
        />
        <Divider />
        <MenuRow
          icon="download-2"
          title="备份与恢复"
          subtitle="本地导入导出 · GitHub 加密备份"
          onPress={() => { onOpenSub('backup') }}
        />
      </Card>

      <SectionHead title="应用" />
      <Card>
        <MenuRow
          icon="setting"
          title="设置"
          subtitle="界面、播放、歌词、搜索与列表"
          onPress={() => { onOpenSub('settings') }}
        />
        <Divider />
        <MenuRow
          icon="available_updates"
          title="软件更新"
          subtitle={version ? `当前版本 v${version}` : '检查新版本'}
          onPress={() => { onOpenSub('update') }}
        />
        <Divider />
        <MenuRow
          icon="help"
          title="关于 M音乐"
          subtitle="版本信息、协议与仓库"
          onPress={() => { onOpenSub('about') }}
        />
        <Divider />
        <MenuRow
          icon="slider"
          title="界面风格"
          subtitle={`${currentModeLabel} · 可切换默认 / 新版 / 简洁大字版`}
          onPress={() => { setStyleOpen(true) }}
        />
      </Card>

      <Text size={11} color={palette.muted} style={{ textAlign: 'center', marginTop: 22 }}>
        M音乐 · 本地增强版
      </Text>

      <BottomSheet visible={styleOpen} onClose={() => { setStyleOpen(false) }} title="界面风格">
        <Card>
          {UI_MODE_OPTIONS.map(option => (
            <View key={option.value}>
              <MenuRow
                icon={option.value === 'classic' ? 'home' : option.value === 'modern' ? 'album' : 'menu'}
                title={option.label}
                subtitle={option.description}
                showArrow={false}
                right={uiMode === option.value
                  ? <Text size={12} color={palette.accent} style={{ fontWeight: '700' }}>当前</Text>
                  : null}
                onPress={() => {
                  if (uiMode === option.value) {
                    setStyleOpen(false)
                    return
                  }
                  setUiMode(option.value)
                  setStyleOpen(false)
                  toast(`已切换到${option.label}`)
                }}
              />
              {option.value !== 'elder' ? <Divider /> : null}
            </View>
          ))}
        </Card>
      </BottomSheet>
    </ScrollView>
  )
})

MineScreen.displayName = 'MineScreen'

const StatBlock = memo(({ label, value }: { label: string, value: number }) => {
  const palette = useNextPalette()
  return (
    <View style={{
      flex: 1,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: palette.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
      alignItems: 'center',
    }}>
      <Text size={19} color={palette.text} style={{ fontWeight: '800' }}>{value}</Text>
      <Text size={11} color={palette.muted} style={{ marginTop: 3 }}>{label}</Text>
    </View>
  )
})

StatBlock.displayName = 'StatBlock'
