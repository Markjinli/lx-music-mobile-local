import { memo } from 'react'
import { View } from 'react-native'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import { createStyle } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import CheckBoxItem from '../../components/CheckBoxItem'

export default memo(() => {
  const t = useI18n()
  const isAutoDownload = useSettingValue('player.isAutoDownload')
  const isAutoSwitchSource = useSettingValue('player.isAutoSwitchSource')
  const isDebugMode = useSettingValue('player.isDebugMode')

  return (
    <View style={styles.content}>
      <CheckBoxItem
        check={isAutoDownload}
        onChange={(value) => { updateSetting({ 'player.isAutoDownload': value }) }}
        helpDesc={t('setting_play_auto_download_tip')}
        label={t('setting_play_auto_download')}
      />
      <CheckBoxItem
        check={isAutoSwitchSource}
        onChange={(value) => { updateSetting({ 'player.isAutoSwitchSource': value }) }}
        helpDesc={t('setting_play_auto_switch_source_tip')}
        label={t('setting_play_auto_switch_source')}
      />
      <CheckBoxItem
        check={isDebugMode}
        onChange={(value) => { updateSetting({ 'player.isDebugMode': value }) }}
        helpDesc={t('setting_play_debug_mode_tip')}
        label={t('setting_play_debug_mode')}
      />
    </View>
  )
})

const styles = createStyle({
  content: {
    marginTop: 5,
  },
})
