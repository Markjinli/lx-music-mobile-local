import { useEffect, useMemo, useState } from 'react'
import playerState from '@/store/player/state'
import { allMusicList, getListMusicSync, getListMusics } from '@/utils/listManage'
import { LIST_IDS } from '@/config/constant'
import { useSettingValue } from '@/store/setting/hook'
import { useI18n } from '@/lang'

export const useTempPlayList = (): LX.Player.TempPlayListItem[] => {
  const [list, setList] = useState(playerState.tempPlayList)
  useEffect(() => {
    const onChange = () => {
      setList([...playerState.tempPlayList])
    }
    global.state_event.on('playTempPlayListChanged', onChange)
    return () => {
      global.state_event.off('playTempPlayListChanged', onChange)
    }
  }, [])
  return list
}

export const useListSongs = (listId: string | null) => {
  const [songs, setSongs] = useState<LX.Music.MusicInfo[]>(() => listId ? [...getListMusicSync(listId)] : [])
  const [loading, setLoading] = useState(!!listId && !allMusicList.has(listId))

  useEffect(() => {
    if (!listId) {
      setSongs([])
      setLoading(false)
      return
    }
    let cancelled = false
    setSongs([...getListMusicSync(listId)])
    setLoading(true)
    void getListMusics(listId).then(list => {
      if (cancelled) return
      setSongs([...list])
    }).catch(err => {
      console.log(err)
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })

    const handleUpdate = (ids: string[]) => {
      if (!ids.includes(listId)) return
      setSongs([...getListMusicSync(listId)])
    }
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [listId])

  return { songs, loading }
}

export const useListCounts = (ids: string[]) => {
  const idsKey = ids.join('|')
  const [counts, setCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    const idList = idsKey ? idsKey.split('|') : []
    if (!idList.length) {
      setCounts({})
      return
    }
    let cancelled = false
    const load = async() => {
      const entries = await Promise.all(idList.map(async id => {
        let list: LX.Music.MusicInfo[] = []
        try {
          list = await getListMusics(id)
        } catch (err) {
          console.log(err)
          list = getListMusicSync(id)
        }
        return [id, list.length] as const
      }))
      if (cancelled) return
      const next: Record<string, number> = {}
      for (const [id, count] of entries) next[id] = count
      setCounts(next)
    }
    void load()

    const handleUpdate = (changedIds: string[]) => {
      if (changedIds.some(id => idList.includes(id))) void load()
    }
    global.app_event.on('myListMusicUpdate', handleUpdate)
    return () => {
      cancelled = true
      global.app_event.off('myListMusicUpdate', handleUpdate)
    }
  }, [idsKey])

  return counts
}

export const useLoveSongs = () => {
  return useListSongs(LIST_IDS.LOVE)
}

export const useSourceName = () => {
  const sourceNameType = useSettingValue('common.sourceNameType')
  const t = useI18n()
  return useMemo(() => {
    return (source?: string) => {
      if (!source) return ''
      return t(`source_${sourceNameType}_${source as LX.OnlineSource}`)
    }
  }, [sourceNameType, t])
}

export const useSourceList = () => {
  const sourceNameType = useSettingValue('common.sourceNameType')
  const t = useI18n()
  return useMemo(() => {
    return (['kw', 'kg', 'tx', 'wy', 'mg'] as LX.OnlineSource[]).map(id => ({
      id,
      name: t(`source_${sourceNameType}_${id}`),
    }))
  }, [sourceNameType, t])
}
