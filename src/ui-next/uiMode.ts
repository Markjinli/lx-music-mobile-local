import { updateSetting } from '@/core/common'
import { useSettingValue } from '@/store/setting/hook'

export type UiMode = 'classic' | 'modern' | 'elder'

export interface UiModeOption {
  value: UiMode
  label: string
  description?: string
}

export const UI_MODE_OPTIONS: UiModeOption[] = [
  { value: 'classic', label: '默认界面', description: '原来的经典界面' },
  { value: 'modern', label: '新版界面', description: '歌单 / 热门 / 搜索 / 我的' },
  { value: 'elder', label: '简洁大字版', description: '字大、按钮大，只保留听过的歌、搜索和播放' },
]

export const useUiMode = (): UiMode => {
  const useNewUi = useSettingValue('common.useNewUi')
  const useElderUi = useSettingValue('common.useElderUi')
  if (useElderUi) return 'elder'
  if (useNewUi) return 'modern'
  return 'classic'
}

export const setUiMode = (mode: UiMode) => {
  updateSetting({
    'common.useElderUi': mode === 'elder',
    'common.useNewUi': mode === 'modern',
  })
}
