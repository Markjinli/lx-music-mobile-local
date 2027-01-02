import { memo } from 'react'
import {
  ScrollView,
  StyleSheet,
  Text as RNText,
  TouchableOpacity,
  View,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useStatusbarHeight } from '@/store/common/hook'
import SettingVerticalMain from '@/screens/Home/Views/Setting/Vertical/Main'
import { ElderSwitch } from './components'
import { ELDER_FONT_INFO, ELDER_FONT_MODES, PREVIEW_COUNTS, useElderTheme } from './theme'
import type { ElderSettingsPage } from './types'

function Options<T extends string | number>({ title, options, value, select }: {
  title: string
  options: readonly T[]
  value: T
  select: (item: T) => void
}) {
  const { palette, fs } = useElderTheme()
  return (
    <View>
      <RNText allowFontScaling={false} style={{ fontSize: fs(22), fontWeight: '800', color: palette.text }}>{title}</RNText>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
        {options.map(item => {
          const selected = value === item
          const label = typeof item === 'number' ? `${item} 行` : ELDER_FONT_INFO[item as keyof typeof ELDER_FONT_INFO].label
          return (
            <TouchableOpacity
              key={item}
              accessibilityRole="button"
              accessibilityLabel={`${title} ${label}`}
              accessibilityState={{ selected }}
              onPress={() => { select(item) }}
              style={{
                flex: 1,
                minHeight: 52,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? palette.accent : palette.surface2,
              }}
            >
              <RNText
                allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit
                style={{ fontSize: fs(19), fontWeight: '800', color: selected ? palette.onAccent : palette.text }}
              >{label}</RNText>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

export interface ElderSettingsOverlayProps {
  page: ElderSettingsPage
  onClose: () => void
  onOpenDetail: () => void
  onBackToMain: () => void
}

export const ElderSettingsOverlay = memo(({
  page,
  onClose,
  onOpenDetail,
  onBackToMain,
}: ElderSettingsOverlayProps) => {
  const { palette, fs, fontMode, setFontMode, lyricFont, setLyricFont, preview, setPreview, dark, setDark } = useElderTheme()
  const statusbarHeight = useStatusbarHeight()

  const handleBack = () => {
    if (page === 'detail') onBackToMain()
    else onClose()
  }

  return (
    <View style={[
      StyleSheet.absoluteFillObject,
      { backgroundColor: palette.bg, paddingTop: statusbarHeight, zIndex: 60 },
    ]}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 6,
      }}>
        <TouchableOpacity
          activeOpacity={0.75}
          accessibilityLabel="返回"
          onPress={handleBack}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            height: 54,
            paddingLeft: 12,
            paddingRight: 18,
            borderRadius: 16,
            backgroundColor: palette.surface,
            borderWidth: 2,
            borderColor: palette.border,
          }}
        >
          <Icon name="chevron-left" size={26} color={palette.text} />
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(20), fontWeight: '700', color: palette.text }}
          >返回</RNText>
        </TouchableOpacity>
        <RNText
          allowFontScaling={false}
          style={{ fontSize: fs(30), fontWeight: '800', color: palette.text, lineHeight: fs(30) * 1.2 }}
        >{page === 'detail' ? '其他设置' : '设置'}</RNText>
      </View>

      {page === 'detail'
        ? (
            <View style={{ flex: 1 }}>
              <SettingVerticalMain />
            </View>
          )
        : (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 30 }}
              showsVerticalScrollIndicator={false}
            >
              <View style={{
                padding: 18,
                borderRadius: 24,
                backgroundColor: palette.surface,
                borderWidth: 2,
                borderColor: palette.border,
                marginBottom: 16,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 6 },
                elevation: 4,
              }}>
                <Options title="界面字体大小" options={ELDER_FONT_MODES} value={fontMode} select={setFontMode} />
                <View style={{ height: 1, backgroundColor: palette.border, marginVertical: 18 }} />
                <Options title="歌词字体大小" options={ELDER_FONT_MODES} value={lyricFont} select={setLyricFont} />
                <View style={{ height: 18 }} />
                <Options title="歌词提前显示" options={PREVIEW_COUNTS} value={preview} select={setPreview} />
              </View>

              <View style={{
                padding: 18,
                borderRadius: 24,
                backgroundColor: palette.surface,
                borderWidth: 2,
                borderColor: palette.border,
                marginBottom: 16,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 6 },
                elevation: 4,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <RNText
                      allowFontScaling={false}
                      style={{ fontSize: fs(23), fontWeight: '800', color: palette.text, lineHeight: fs(23) * 1.35 }}
                    >深色模式</RNText>
                    <RNText
                      allowFontScaling={false}
                      style={{ marginTop: 4, fontSize: fs(17), lineHeight: fs(17) * 1.55, color: palette.muted }}
                    >晚上看屏幕更柔和</RNText>
                  </View>
                  <ElderSwitch value={dark} onChange={setDark} />
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onOpenDetail}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  minHeight: 76,
                  paddingVertical: 14,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                  backgroundColor: palette.surface,
                  borderWidth: 2,
                  borderColor: palette.border,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOpacity: 0.1,
                  shadowRadius: 18,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: 4,
                }}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <RNText
                    allowFontScaling={false}
                    style={{ fontSize: fs(22), fontWeight: '800', color: palette.text, lineHeight: fs(22) * 1.35 }}
                  >其他设置</RNText>
                  <RNText
                    allowFontScaling={false}
                    style={{ marginTop: 2, fontSize: fs(16), lineHeight: fs(16) * 1.5, color: palette.muted }}
                  >进入现有的详细设置页面</RNText>
                </View>
                <Icon name="chevron-right" size={26} color={palette.muted} />
              </TouchableOpacity>

              <View style={{
                padding: 20,
                borderRadius: 24,
                backgroundColor: palette.surface,
                borderWidth: 2,
                borderColor: palette.border,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{
                    width: 42,
                    height: 42,
                    borderRadius: 13,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: palette.accent,
                    flexShrink: 0,
                  }}>
                    <RNText
                      allowFontScaling={false}
                      style={{ fontSize: 24, fontWeight: '800', color: palette.onAccent }}
                    >M</RNText>
                  </View>
                  <RNText
                    allowFontScaling={false}
                    style={{ fontSize: fs(23), fontWeight: '800', color: palette.text }}
                  >M音乐</RNText>
                </View>
                <RNText
                  allowFontScaling={false}
                  style={{ marginTop: 6, fontSize: fs(17), color: palette.muted }}
                >版本 {process.versions.app ?? ''}</RNText>
                <RNText
                  allowFontScaling={false}
                  style={{ marginTop: 12, fontSize: fs(18), lineHeight: fs(18) * 1.75, color: palette.text2 }}
                >这是为长辈简化的界面：只保留听过的歌、搜索和播放。常用设置之外，原有详细设置都收在「其他设置」里。</RNText>
              </View>
            </ScrollView>
          )}
    </View>
  )
})

ElderSettingsOverlay.displayName = 'ElderSettingsOverlay'
