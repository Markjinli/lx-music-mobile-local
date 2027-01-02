import { memo, type ComponentProps, type ReactNode } from 'react'
import {
  StyleSheet,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { useNextPalette } from '../theme'

export type IconName = ComponentProps<typeof Icon>['name']

export interface IconButtonProps {
  name: IconName
  size?: number
  color?: string
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  rotate?: string
  hitSlop?: number
}

export const IconButton = memo(({ name, size = 20, color, onPress, style, disabled, rotate, hitSlop = 8 }: IconButtonProps) => {
  return (
    <TouchableOpacity
      activeOpacity={0.65}
      disabled={!onPress || disabled === true}
      onPress={onPress}
      hitSlop={{ top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop }}
      style={[styles.iconBtn, style]}
    >
      <Icon name={name} size={size} color={color} style={rotate ? { transform: [{ rotate }] } : undefined} />
    </TouchableOpacity>
  )
})

IconButton.displayName = 'IconButton'

export interface RoundButtonProps {
  name: IconName
  onPress?: () => void
  size?: number
  iconSize?: number
  style?: StyleProp<ViewStyle>
  color?: string
  disabled?: boolean
  rotate?: string
}

export const RoundButton = memo(({ name, onPress, size = 40, iconSize = 19, style, color, disabled, rotate }: RoundButtonProps) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={!onPress || disabled === true}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={[{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.surface2,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: palette.border,
      }, style]}
    >
      <Icon name={name} size={iconSize} color={color ?? palette.text} style={rotate ? { transform: [{ rotate }] } : undefined} />
    </TouchableOpacity>
  )
})

RoundButton.displayName = 'RoundButton'

export interface ChipProps {
  label: string
  active?: boolean
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  small?: boolean
}

export const Chip = memo(({ label, active, onPress, style, small }: ChipProps) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      style={[{
        flexShrink: 0,
        paddingHorizontal: small ? 10 : 14,
        height: small ? 30 : 34,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? palette.accent : palette.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: active ? 'transparent' : palette.border,
      }, style]}
    >
      <Text
        size={small ? 12 : 12.5}
        color={active ? palette.onAccent : palette.text2}
        style={{ fontWeight: active ? '700' : '500' }}
        numberOfLines={1}
      >{label}</Text>
    </TouchableOpacity>
  )
})

Chip.displayName = 'Chip'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

export interface SegmentedProps<T extends string> {
  options: Array<SegmentedOption<T>>
  value: T
  onChange: (value: T) => void
  style?: StyleProp<ViewStyle>
}

export function Segmented<T extends string>({ options, value, onChange, style }: SegmentedProps<T>) {
  const palette = useNextPalette()
  return (
    <View style={[{
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: 14,
      backgroundColor: palette.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
    }, style]}>
      {options.map(option => {
        const active = option.value === value
        return (
          <TouchableOpacity
            key={option.value}
            activeOpacity={0.75}
            onPress={() => { onChange(option.value) }}
            style={{
              flex: 1,
              height: 34,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? palette.surface3 : 'transparent',
            }}
          >
            <Text size={13} color={active ? palette.text : palette.muted} style={{ fontWeight: '700' }}>{option.label}</Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

export interface PillButtonProps {
  label: string
  icon?: IconName
  kind?: 'primary' | 'ghost' | 'danger'
  onPress?: () => void
  small?: boolean
  block?: boolean
  active?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

export const PillButton = memo(({ label, icon, kind = 'ghost', onPress, small, block, active, disabled, style }: PillButtonProps) => {
  const palette = useNextPalette()
  const isPrimary = kind === 'primary'
  const isDanger = kind === 'danger'
  const bg = isPrimary
    ? palette.accent
    : isDanger
      ? 'rgba(255, 92, 122, 0.14)'
      : active
        ? palette.accentSoft
        : palette.surface
  const color = isPrimary
    ? palette.onAccent
    : isDanger
      ? palette.danger
      : active
        ? palette.accent
        : palette.text
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={!onPress || disabled === true}
      onPress={onPress}
      style={[{
        height: small ? 34 : 42,
        paddingHorizontal: small ? 14 : 18,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 6,
        backgroundColor: bg,
        borderWidth: isPrimary || isDanger ? 0 : StyleSheet.hairlineWidth,
        borderColor: active ? 'transparent' : palette.border,
        opacity: disabled ? 0.5 : 1,
        ...(block ? { alignSelf: 'stretch' } : null),
      }, style]}
    >
      {icon ? <Icon name={icon} size={small ? 14 : 16} color={color} /> : null}
      <Text size={small ? 12.5 : 13} color={color} style={{ fontWeight: '700' }} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  )
})

PillButton.displayName = 'PillButton'

export const SectionHead = memo(({ title, subtitle, right, style }: {
  title: string
  subtitle?: string
  right?: ReactNode
  style?: StyleProp<ViewStyle>
}) => {
  const palette = useNextPalette()
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 8, paddingHorizontal: 2, gap: 8 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexShrink: 1 }}>
        <Text size={15} color={palette.text} style={{ fontWeight: '800' }} numberOfLines={1}>{title}</Text>
        {subtitle
          ? <Text size={11.5} color={palette.muted} style={{ marginLeft: 6 }} numberOfLines={1}>{subtitle}</Text>
          : null}
      </View>
      {right}
    </View>
  )
})

SectionHead.displayName = 'SectionHead'

export const PageHeader = memo(({ kicker, title, right }: { kicker: string, title: string, right?: ReactNode }) => {
  const palette = useNextPalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 10, paddingBottom: 14, paddingHorizontal: 2, gap: 10 }}>
      <View style={{ flexShrink: 1 }}>
        <Text size={11.5} color={palette.muted} style={{ fontWeight: '700', letterSpacing: 1.2, marginBottom: 3 }}>{kicker}</Text>
        <Text size={28} color={palette.text} style={{ fontWeight: '900', letterSpacing: -0.6 }}>{title}</Text>
      </View>
      {right}
    </View>
  )
})

PageHeader.displayName = 'PageHeader'

export const EmptyView = memo(({ icon, title, hint, style }: {
  icon?: IconName
  title: string
  hint?: string
  style?: StyleProp<ViewStyle>
}) => {
  const palette = useNextPalette()
  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center', paddingVertical: 36, paddingHorizontal: 24 }, style]}>
      {icon ? <Icon name={icon} size={34} color={palette.muted} style={{ marginBottom: 12, opacity: 0.7 }} /> : null}
      <Text size={14} color={palette.text2} style={{ textAlign: 'center', fontWeight: '600' }}>{title}</Text>
      {hint ? <Text size={12} color={palette.muted} style={{ textAlign: 'center', marginTop: 6, lineHeight: 18 }}>{hint}</Text> : null}
    </View>
  )
})

EmptyView.displayName = 'EmptyView'

export const MenuRow = memo(({
  icon,
  title,
  subtitle,
  right,
  onPress,
  iconColor,
  iconBg,
  showArrow = true,
  style,
}: {
  icon?: IconName
  title: string
  subtitle?: string
  right?: ReactNode
  onPress?: () => void
  iconColor?: string
  iconBg?: string
  showArrow?: boolean
  style?: StyleProp<ViewStyle>
}) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 }, style]}
    >
      {icon
        ? (
            <View style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: iconBg ?? palette.surface2,
            }}>
              <Icon name={icon} size={18} color={iconColor ?? palette.text2} />
            </View>
          )
        : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text size={14} color={palette.text} style={{ fontWeight: '600' }} numberOfLines={1}>{title}</Text>
        {subtitle
          ? <Text size={11.5} color={palette.muted} style={{ marginTop: 2, lineHeight: 16 }} numberOfLines={2}>{subtitle}</Text>
          : null}
      </View>
      {right}
      {showArrow ? <Icon name="chevron-right" size={14} color={palette.muted} /> : null}
    </TouchableOpacity>
  )
})

MenuRow.displayName = 'MenuRow'

export const Card = ({ children, style }: { children: ReactNode, style?: StyleProp<ViewStyle> }) => {
  const palette = useNextPalette()
  return (
    <View style={[{
      backgroundColor: palette.surface,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
      overflow: 'hidden',
    }, style]}>
      {children}
    </View>
  )
}

export const Divider = ({ style }: { style?: StyleProp<ViewStyle> }) => {
  const palette = useNextPalette()
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: palette.border, marginLeft: 14 }, style]} />
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
