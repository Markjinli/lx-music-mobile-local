import { useEffect, useState } from 'react'
import { getData, saveData } from '@/plugins/storage'
import { ELDER_FONT_MODES, PREVIEW_COUNTS, type PreviewCount, type ElderFontMode } from './theme'

const SETTINGS_KEY = '@ui_next_elder_settings_v1'

export const readElderSettings = async() => getData<Partial<ElderSettings>>(SETTINGS_KEY)

interface ElderSettings {
  fontMode: ElderFontMode | 'xs'
  lyricFont: ElderFontMode
  preview: PreviewCount
  dark: boolean
}

export const useElderSettings = () => {
  const [fontMode, setFontMode] = useState<ElderFontMode>('md')
  const [lyricFont, setLyricFont] = useState<ElderFontMode>('md')
  const [preview, setPreview] = useState<PreviewCount>(2)
  const [dark, setDark] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    void readElderSettings().then(data => {
      if (cancelled) return
      if (data) {
        const mode = data.fontMode === 'xs' ? 'sm' : data.fontMode
        const initial = mode && ELDER_FONT_MODES.includes(mode) ? mode : 'md'
        setFontMode(initial)
        setLyricFont(data.lyricFont && ELDER_FONT_MODES.includes(data.lyricFont) ? data.lyricFont : initial)
        if (data.preview && PREVIEW_COUNTS.includes(data.preview)) setPreview(data.preview)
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
    void saveData(SETTINGS_KEY, { fontMode, lyricFont, preview, dark }).catch(err => { console.log(err) })
  }, [fontMode, lyricFont, preview, dark, loaded])

  return {
    fontMode,
    lyricFont,
    setLyricFont,
    preview,
    setPreview,
    dark,
    loaded,
    setFontMode,
    setDark,
  }
}
