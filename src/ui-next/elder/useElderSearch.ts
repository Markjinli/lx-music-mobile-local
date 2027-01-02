import { useCallback, useEffect, useRef, useState } from 'react'
import { search as searchMusic } from '@/core/search/music'
import { getSearchHistory, removeHistoryWord, clearHistoryList } from '@/core/search/search'
import searchActions from '@/store/search/action'
import { saveSearchHistory } from '@/utils/data'
import { toast } from '@/utils/tools'

export const useElderSearch = () => {
  const [query, setQuery] = useState('')
  const [ran, setRan] = useState(false)
  const [results, setResults] = useState<LX.Music.MusicInfoOnline[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<string[]>([])
  const requestRef = useRef(0)

  useEffect(() => {
    void getSearchHistory().then(list => { setHistory([...list]) }).catch(err => { console.log(err) })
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
    setResults([])
    void recordHistory(q)
    try {
      const list = await searchMusic(q, 1, 'all')
      if (requestId !== requestRef.current) return false
      setResults(list)
      return true
    } catch (err) {
      console.log(err)
      if (requestId !== requestRef.current) return false
      setError('搜索失败，请检查网络后重试')
      return false
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [query, recordHistory])

  const changeQuery = useCallback((text: string) => {
    setQuery(text)
    setRan(false)
    setResults([])
    setError(null)
    requestRef.current++
    setLoading(false)
  }, [])

  const clearSearch = useCallback(() => {
    setQuery('')
    setRan(false)
    setResults([])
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
