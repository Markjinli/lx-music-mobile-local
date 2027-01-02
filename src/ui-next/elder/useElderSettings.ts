import { useEffect, useState } from 'react'
import { getData, saveData } from '@/plugins/storage'
import { ELDER_FONT_INFO, type ElderFontMode } from './theme'

const SETTINGS_KEY = '@ui_next_elder_settings_v1'

interface ElderSettings {
  fontMode: ElderFontMode
  dark: boolean
}

export const useElderSettings = () => {
  const [fontMode, setFontMode] = useState<ElderFontMode>('md')
  const [dark, setDark] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    void getData<Partial<ElderSettings>>(SETTINGS_KEY).then(data => {
      if (cancelled) return
      if (data) {
        if (data.fontMode && ELDER_FONT_INFO[data.fontMode]) setFontMode(data.fontMode)
        if (typeof data.dark === 'boolean') setDark(data.dark)
      }
      setLoaded(true)
    }).catch(err => {
      console.log(err)
      if (!cancelled) setLoaded(true)
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!loaded) return
    void saveData(SETTINGS_KEY, { fontMode, dark }).catch(err => { console.log(err) })
  }, [fontMode, dark, loaded])

  return {
    fontMode,
    dark,
    loaded,
    setFontMode,
    setDark,
  }
}
