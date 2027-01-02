import { memo, type ReactNode } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import Text from '@/components/common/Text'
import { useNextPalette } from '../theme'
import { IconButton } from './Basic'

export interface BottomSheetProps {
  visible: boolean
  onClose: () => void
  title?: string
  children?: ReactNode
  scrollable?: boolean
  maxHeightRatio?: number
}

export const BottomSheet = memo(({
  visible,
  onClose,
  title,
  children,
  scrollable = true,
  maxHeightRatio = 0.84,
}: BottomSheetProps) => {
  const palette = useNextPalette()
  const { height } = useWindowDimensions()
  const maxHeight = Math.round(height * maxHeightRatio)

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0, 0, 0, 0.58)' }]} onPress={onClose} />
        <View style={{
          backgroundColor: palette.surface,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          maxHeight,
          paddingBottom: 12,
          borderWidth: StyleSheet.hairlineWidth,
          borderBottomWidth: 0,
          borderColor: palette.border,
        }}>
          <View style={{ alignItems: 'center', paddingTop: 9, paddingBottom: 3 }}>
            <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: palette.borderStrong }} />
          </View>
          {title
            ? (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingLeft: 18,
                  paddingRight: 8,
                  paddingVertical: 8,
                }}>
                  <Text size={16} color={palette.text} style={{ fontWeight: '800', flex: 1 }} numberOfLines={1}>{title}</Text>
                  <IconButton name="close" size={18} color={palette.muted} onPress={onClose} />
                </View>
              )
            : null}
          {scrollable
            ? (
                <ScrollView
                  style={{ flexShrink: 1 }}
                  contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 14 }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {children}
                </ScrollView>
              )
            : children}
        </View>
      </View>
    </Modal>
  )
})

BottomSheet.displayName = 'BottomSheet'
