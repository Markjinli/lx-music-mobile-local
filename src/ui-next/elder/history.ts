import { useEffect, useMemo, useState } from 'react'
import { getData, saveData } from '@/plugins/storage'

const HISTORY_KEY = '@ui_next_elder_history_v1'
const MAX_HISTORY = 200

export interface ElderHistoryEntry {
  song: LX.Music.MusicInfo
  time: number
}

export interface ElderHistorySection {
  title: '今天' | '昨天' | '更早'
  data: ElderHistoryEntry[]
}

const normalizeEntry = (entry: unknown): ElderHistoryEntry | null => {
  if (!entry || typeof entry !== 'object') return null
  const data = entry as Partial<ElderHistoryEntry>
  if (!data.song || typeof data.song !== 'object' || typeof data.song.id !== 'string' || !data.song.id) return null
  if (typeof data.time !== 'number' || !Number.isFinite(data.time)) return null
  return { song: data.song, time: data.time }
}

const startOfDay = (time: number) => {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export const useElderHistory = (currentSong: LX.Music.MusicInfo | null) => {
  const [entries, setEntries] = useState<ElderHistoryEntry[]>([])
  const [removedId, setRemovedId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    void getData<ElderHistoryEntry[] | { entries: ElderHistoryEntry[], removedId: string | null }>(HISTORY_KEY).then(data => {
      if (cancelled) return
      const saved = Array.isArray(data) ? data : data?.entries
      if (data && !Array.isArray(data)) setRemovedId(data.removedId ?? null)
      if (Array.isArray(saved)) {
        const valid = saved.map(normalizeEntry).filter((item): item is ElderHistoryEntry => item != null)
        setEntries(valid)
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
    void saveData(HISTORY_KEY, removedId ? { entries, removedId } : entries).catch(err => { console.log(err) })
  }, [entries, loaded, removedId])

  const currentId = currentSong?.id ?? null
  useEffect(() => {
    if (!loaded || !currentSong || !currentId) return
    if (currentId === removedId) return
    if (removedId) setRemovedId(null)
    setEntries(prev => {
      if (prev.some(item => item.song.id === currentId)) return prev
      return [{ song: currentSong, time: Date.now() }, ...prev].slice(0, MAX_HISTORY)
    })
  }, [loaded, currentSong, currentId, removedId])

  const sections = useMemo<ElderHistorySection[]>(() => {
    const now = Date.now()
    const todayStart = startOfDay(now)
    const yesterdayStart = startOfDay(todayStart - 1)
    const groups: Record<ElderHistorySection['title'], ElderHistoryEntry[]> = {
      今天: [],
      昨天: [],
      更早: [],
    }
    for (const entry of entries) {
      if (entry.time >= todayStart) groups.今天.push(entry)
      else if (entry.time >= yesterdayStart) groups.昨天.push(entry)
      else groups.更早.push(entry)
    }
    return (['今天', '昨天', '更早'] as const)
      .map(title => ({ title, data: groups[title] }))
      .filter(section => section.data.length > 0)
  }, [entries])

  const flatSongs = useMemo(() => {
    return sections.flatMap(section => section.data.map(item => item.song))
  }, [sections])

  return {
    remove: (id: string) => {
      if (id === currentId) setRemovedId(id)
      setEntries(prev => prev.filter(item => item.song.id !== id))
    },
    entries,
    sections,
    flatSongs,
    loaded,
  }
}
