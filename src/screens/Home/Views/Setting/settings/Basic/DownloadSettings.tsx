import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Linking, Text, TouchableOpacity, View } from 'react-native'
import ChoosePath, { type ChoosePathType } from '@/components/common/ChoosePath'
import { DEFAULT_DOWNLOAD_DIR, testDownloadDir } from '@/core/autoDownload'
import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'
import { useTheme } from '@/store/theme/hook'
import { checkStoragePermissions, requestStoragePermission, toast } from '@/utils/tools'
import { checkOverlayPermission, openOverlayPermissionActivity } from '@/utils/nativeModules/lyricDesktop'
import { isIgnoringBatteryOptimization, isNotificationsEnabled, requestIgnoreBatteryOptimization, requestNotificationPermission } from '@/utils/nativeModules/utils'

const checks = [
  { label: '文件存储', check: checkStoragePermissions, request: requestStoragePermission },
  { label: '播放通知', check: isNotificationsEnabled, request: requestNotificationPermission },
  { label: '桌面歌词悬浮窗', check: async() => checkOverlayPermission().then(() => true, () => false), request: openOverlayPermissionActivity },
  { label: '忽略电池优化', check: isIgnoringBatteryOptimization, request: requestIgnoreBatteryOptimization },
]

export default function DownloadSettings() {
  const theme = useTheme()
  const text = theme['c-font']
  const accent = theme['c-primary']
  const fs = (size: number) => size * 0.8
  const path = useSettingValue('download.directory') || DEFAULT_DOWNLOAD_DIR
  const enabled = useSettingValue('player.isAutoDownload')
  const picker = useRef<ChoosePathType>(null)
  const [results, setResults] = useState<Array<boolean | null> | null>(null)
  const [status, setStatus] = useState('')
  const generation = useRef(0)
  const inspect = useCallback(async() => {
    const id = ++generation.current
    setStatus('正在检测…')
    const values = await Promise.all(checks.map(async item => item.check().catch(() => null)))
    if (generation.current !== id) return
    setResults(values)
    const message = values[0]
      ? await testDownloadDir(path).then(() => '下载目录可读写', () => '下载目录不可用，请更换目录')
      : '请先允许文件存储，再检测下载目录'
    if (generation.current === id) setStatus(message)
  }, [path])
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active' && results) void inspect()
    })
    return () => { listener.remove() }
  }, [inspect, results])
  const choose = async(dir: string) => {
    try {
      if (!await checkStoragePermissions()) {
        toast('请先允许文件存储')
        return
      }
      await testDownloadDir(dir)
      generation.current++
      updateSetting({ 'download.directory': dir === DEFAULT_DOWNLOAD_DIR ? '' : dir })
      setStatus('下载目录可读写')
      toast('歌曲下载目录已保存')
    } catch {
      toast('目录无法读写，已保留原设置', 'long')
    }
  }
  const openSettings = () => { void Linking.openSettings().catch(() => { toast('请在系统设置中打开应用权限') }) }
  const button = (label: string, action: () => void) => (
    <TouchableOpacity accessibilityRole="button" onPress={action} style={{ justifyContent: 'center', minHeight: 46, paddingHorizontal: 4 }}>
      <Text allowFontScaling={false} style={{ fontSize: fs(18), fontWeight: '700', color: accent }}>{label}</Text>
    </TouchableOpacity>
  )
  const title = { color: text, fontSize: fs(22), fontWeight: '800' as const }
  const detail = { color: text, fontSize: fs(17), lineHeight: fs(25) }
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const }
  return (
    <View style={{ marginHorizontal: 25, paddingVertical: 6 }}>
      <View style={row}>
        <Text allowFontScaling={false} style={title}>权限检测</Text>
        {button(results ? '重新检测' : '开始检测', () => { void inspect() })}
      </View>
      {results && checks.map((item, index) => (
        <View key={item.label} style={row}>
          <Text allowFontScaling={false} style={detail}>{item.label}</Text>
          {results[index] === true
            ? <Text allowFontScaling={false} style={{ ...detail, color: accent, paddingVertical: 8 }}>已开启</Text>
            : button(results[index] === false ? '去开启' : '去检查', () => {
              void item.request().then(async value => {
                if (index === 0 && value === null) openSettings()
                await inspect()
              }).catch(openSettings)
            })}
        </View>
      ))}
      {results && button('系统应用设置', openSettings)}
      <View style={{ height: 1, backgroundColor: text, opacity: 0.12, marginVertical: 12 }} />
      <Text allowFontScaling={false} style={title}>歌曲下载目录</Text>
      <Text selectable style={{ ...detail, marginVertical: 8 }}>{path}</Text>
      <Text allowFontScaling={false} style={detail}>{enabled ? '试听时自动保存，再听优先播放本地歌曲。' : '自动下载已关闭，仍可播放已保存的歌曲。'}更换目录不会移动旧文件。</Text>
      {!!status && <Text allowFontScaling={false} style={{ ...detail, color: text, marginTop: 8 }}>{status}</Text>}
      <View style={row}>
        {button('更换目录', () => { picker.current?.show({ title: '选择歌曲下载目录', dirOnly: true }) })}
        {path !== DEFAULT_DOWNLOAD_DIR && button('恢复默认', () => { void choose(DEFAULT_DOWNLOAD_DIR) })}
      </View>
      <ChoosePath ref={picker} onConfirm={dir => { void choose(dir) }} />
    </View>
  )
}
