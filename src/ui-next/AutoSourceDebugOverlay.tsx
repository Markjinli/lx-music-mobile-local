import { memo, useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'
import { subscribeAutoSourceDebug, type AutoSourceDebugState } from '@/core/music/autoSourceDebug'

export const AutoSourceDebugOverlay = memo(() => {
  const debugMode = useSettingValue('player.isDebugMode')
  const autoSwitch = useSettingValue('player.isAutoSwitchSource')
  const enabled = debugMode && autoSwitch
  const [state, setState] = useState<AutoSourceDebugState | null>(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (!enabled) {
      setState(null)
      return
    }
    return subscribeAutoSourceDebug(next => {
      setState(next)
      if (next) setNow(Date.now())
    })
  }, [enabled])

  useEffect(() => {
    if (!enabled || !state) return
    const timer = setInterval(() => {
      setNow(Date.now())
    }, 250)
    return () => { clearInterval(timer) }
  }, [enabled, state])

  if (!enabled || !state) return null

  const elapsed = Math.max(0, Math.floor((now - state.startedAt) / 1000))
  const isSource = state.stage === 'source'
  const remaining = state.timeoutMs
    ? Math.max(0, Math.ceil((state.startedAt + state.timeoutMs - now) / 1000))
    : null
  const song = [state.songName, state.singer].filter(Boolean).join(' - ')
  let title = '当前平台音源均失败，正在查找其他平台的同名歌曲…'
  if (isSource) {
    title = `正在尝试「${state.apiName ?? '当前音源'}」的${state.platformName ?? ''}链接`
  }
  let detail = `已等待 ${elapsed} 秒`
  if (isSource && remaining != null) {
    detail = remaining > 0
      ? `已等待 ${elapsed} 秒 · ${remaining} 秒后自动切换`
      : `已等待 ${elapsed} 秒 · 即将自动切换`
  }

  return (
    <View pointerEvents="none" style={styles.container}>
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <ActivityIndicator size="small" color="#9ec1ff" />
            <Text style={styles.badge}>
              {isSource && state.attempt && state.total
                ? `自动切换音源 ${state.attempt}/${state.total}`
                : '自动切换音源'}
            </Text>
          </View>
          {song
            ? <Text numberOfLines={1} style={styles.song}>{song}</Text>
            : null}
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </View>
  )
})

AutoSourceDebugOverlay.displayName = 'AutoSourceDebugOverlay'

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 108,
    zIndex: 1000,
    elevation: 30,
  },
  card: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(13, 19, 29, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  badge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9ec1ff',
  },
  song: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(235, 242, 255, 0.72)',
    textAlign: 'right',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
    color: '#ffffff',
  },
  detail: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
    color: 'rgba(215, 227, 245, 0.82)',
  },
})
