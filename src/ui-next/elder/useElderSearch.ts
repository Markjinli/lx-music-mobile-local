import { useCallback, useEffect, useRef, useState } from 'react'
import { getSearchHistory, removeHistoryWord, clearHistoryList } from '@/core/search/search'
import musicSdk from '@/utils/musicSdk'
import { toNewMusicInfo } from '@/utils'
import { useSettingValue } from '@/store/setting/hook'
import { similar, sortInsert } from '@/utils/common'
import searchActions from '@/store/search/action'
import { saveSearchHistory } from '@/utils/data'
import { toast } from '@/utils/tools'

const SEARCH_TIMEOUT = 5000
const TIMEOUT = new Error('search timeout')
const SEARCH_LIMIT = 30

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => { reject(TIMEOUT) }, ms)
  })
  try {
    return await Promise.race([promise, timeoutPromise])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const sortByKeyword = (list: LX.Music.MusicInfoOnline[], keyword: string) => {
  const arr: Array<{ num: number, data: LX.Music.MusicInfoOnline }> = []
  for (const item of list) {
    sortInsert(arr, { num: similar(keyword, `${item.name} ${item.singer}`), data: item })
  }
  return arr.map(item => item.data).reverse()
}

const searchPlatform = async(id: LX.OnlineSource, text: string) => {
  const request = musicSdk[id].musicSearch.search(text, 1, SEARCH_LIMIT) as Promise<{ list: unknown[] }>
  const result = await withTimeout(request, SEARCH_TIMEOUT)
  if (!Array.isArray(result?.list)) throw new Error('invalid search response')
  return sortByKeyword(result.list.map(song => toNewMusicInfo(song) as LX.Music.MusicInfoOnline), text)
}

export const useElderSearch = () => {
  const [query, setQuery] = useState('')
  const [ran, setRan] = useState(false)
  const [results, setResults] = useState<LX.Music.MusicInfoOnline[]>([])
  const [resultsQuery, setResultsQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<string[]>([])
  const requestRef = useRef(0)
  const debug = useSettingValue('player.isDebugMode')
  const [timings, setTimings] = useState<string[]>([])

  useEffect(() => {
    void getSearchHistory().then(list => { setHistory([...list]) }).catch(err => { console.log(err) })
    return () => { requestRef.current = -1 }
  }, [])

  const recordHistory = useCallback(async(word: string) => {
    try {
      const list = await getSearchHistory()
      const next = [word, ...list.filter(item => item !== word)].slice(0, 15)
      searchActions.setHistoryWord(next)
      setHistory(next)
      await saveSearchHistory(next)
    } catch (err) {
      console.log(err)
    }
  }, [])

  const runSearch = useCallback(async(word?: string): Promise<boolean> => {
    const q = (word ?? query).trim()
    if (!q) {
      toast('请先输入歌名或歌手')
      return false
    }
    const requestId = ++requestRef.current
    setQuery(q)
    setRan(true)
    setLoading(true)
    setError(null)
    void recordHistory(q)
    const sources = musicSdk.sources
    const times = sources.map(({ name }) => `${name} · 等待中`)
    setTimings(debug ? [...times] : [])
    const seen = new Set<string>()
    const list: LX.Music.MusicInfoOnline[] = []
    let successes = 0
    await Promise.all(sources.map(async({ id, name }, index) => {
      const start = Date.now()
      let status = ''
      try {
        const batch = await searchPlatform(id as LX.OnlineSource, q)
        if (requestId !== requestRef.current) return
        const previous = list.length
        for (const song of batch) {
          if (!song?.name || !song.id) continue
          const key = song.singer ? `${song.name.trim()}\n${song.singer.trim()}`.toLowerCase() : song.id
          if (seen.has(key) || seen.has(song.id)) continue
          seen.add(key)
          seen.add(song.id)
          list.push(song)
        }
        successes++
        if (list.length > previous) {
          setResults([...list])
          if (!previous) {
            setResultsQuery(q)
            setLoading(false)
          }
        }
        if (!batch.length) status = '无结果'
      } catch (err) {
        status = err === TIMEOUT ? '超时' : '失败'
      }
      if (debug && requestId === requestRef.current) {
        times[index] = `${name} · ${((Date.now() - start) / 1000).toFixed(2)} 秒 ${status}`
        setTimings([...times])
      }
    }))
    if (requestId !== requestRef.current) return false
    setLoading(false)
    if (!successes) {
      setError('搜索失败，请检查网络后重试')
      return false
    }
    if (!list.length) {
      setResults([])
      setResultsQuery(q)
    }
    return true
  }, [query, recordHistory, debug])

  const changeQuery = useCallback((text: string) => {
    setTimings([])
    setQuery(text)
    setError(null)
    requestRef.current++
    setLoading(false)
  }, [])

  const clearSearch = useCallback(() => {
    setTimings([])
    setQuery('')
    setRan(false)
    setResults([])
    setResultsQuery('')
    setError(null)
    requestRef.current++
    setLoading(false)
  }, [])

  const handleRemoveHistory = useCallback((index: number) => {
    removeHistoryWord(index)
    setHistory(prev => prev.filter((_, idx) => idx !== index))
  }, [])

  const handleClearHistory = useCallback(() => {
    clearHistoryList()
    setHistory([])
  }, [])

  return {
    query,
    ran,
    results,
    resultsQuery,
    timings: debug ? timings : [],
    loading,
    error,
    history,
    removeHistory: handleRemoveHistory,
    clearHistory: handleClearHistory,
    runSearch,
    changeQuery,
    clearSearch,
  }
}
