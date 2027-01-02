import { memo } from 'react'
import { View } from 'react-native'
import Text from '@/components/common/Text'
import { useTheme } from '@/store/theme/hook'
import CheckBoxItem from '@/screens/Home/Views/Setting/components/CheckBoxItem'
import { toast } from '@/utils/tools'
import { UI_MODE_OPTIONS, setUiMode, useUiMode } from '../uiMode'

export default memo(() => {
  const theme = useTheme()
  const mode = useUiMode()

  return (
    <View style={{ marginTop: 5 }}>
      <Text size={14} color={theme['c-font']} style={{ paddingLeft: 25, marginBottom: 2, fontWeight: '700' }}>
        界面风格
      </Text>
      {UI_MODE_OPTIONS.map(option => (
        <CheckBoxItem
          key={option.value}
          check={mode === option.value}
          label={option.label}
          onChange={() => {
            if (mode === option.value) return
            setUiMode(option.value)
            toast(`已切换到${option.label}`)
          }}
        />
      ))}
    </View>
  )
})
