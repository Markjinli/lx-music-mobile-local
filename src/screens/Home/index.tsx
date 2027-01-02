import { useEffect } from 'react'
import { View } from 'react-native'
import { useHorizontalMode } from '@/utils/hooks'
import PageContent from '@/components/PageContent'
import { setComponentId } from '@/core/common'
import { COMPONENT_IDS } from '@/config/constant'
import Vertical from './Vertical'
import Horizontal from './Horizontal'
import { navigations } from '@/navigation'
import settingState from '@/store/setting/state'
import NextHome from '@/ui-next'
import { ElderHome } from '@/ui-next/elder/ElderHome'
import { useUiMode } from '@/ui-next/uiMode'
import { AutoSourceDebugOverlay } from '@/ui-next/AutoSourceDebugOverlay'


interface Props {
  componentId: string
}


export default ({ componentId }: Props) => {
  const isHorizontalMode = useHorizontalMode()
  const uiMode = useUiMode()
  useEffect(() => {
    setComponentId(COMPONENT_IDS.home, componentId)
    // eslint-disable-next-line react-hooks/exhaustive-deps

    if (
      settingState.setting['player.startupPushPlayDetailScreen'] &&
      !settingState.setting['common.useNewUi'] &&
      !settingState.setting['common.useElderUi']
    ) {
      navigations.pushPlayDetailScreen(componentId, true)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  let content: React.ReactNode
  if (uiMode === 'elder') {
    content = <ElderHome />
  } else if (uiMode === 'modern') {
    content = <NextHome />
  } else {
    content = (
      <PageContent>
        {
          isHorizontalMode
            ? <Horizontal />
            : <Vertical />
        }
      </PageContent>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      {content}
      <AutoSourceDebugOverlay />
    </View>
  )
}
