import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  Keyboard,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { search as searchMusic } from '@/core/search/music'
import { search as searchSonglist } from '@/core/search/songlist'
import {
  clearHistoryList,
  getSearchHistory,
  removeHistoryWord,
} from '@/core/search/search'
import { getList as getHotSearchList } from '@/core/hotSearch'
import searchActions from '@/store/search/action'
import { usePlayMusicInfo, useIsPlay } from '@/store/player/hook'
import { saveSearchHistory } from '@/utils/data'
import { playOnlineSong } from '../actions'
import { useSourceList, useSourceName } from '../hooks'
import { useNextPalette } from '../theme'
import { Cover } from '../components/Cover'
import { SongRow } from '../components/SongRow'
import { SongMenuSheet } from '../components/SongMenuSheet'
import {
  Card,
  Chip,
  EmptyView,
  IconButton,
  PageHeader,
  PillButton,
  SectionHead,
  Segmented,
} from '../components/Basic'
import { OnlineDetailOverlay, type OnlineDetailTarget } from '../overlays/OnlineDetailOverlay'
import { viewSong, type AnyMusic } from '../utils'
import type { SearchType } from '../types'
import type { ListInfoItem } from '@/store/songlist/state'

type SearchSource = LX.OnlineSource | 'all'

const TYPE_OPTIONS: Array<{ value: SearchType, label: string }> = [
  { value: 'music', label: '单曲' },
  { value: 'songlist', label: '歌单' },
]

interface SonglistCardProps {
  item: ListInfoItem
  width: number
  onPress: () => void
}

const SonglistCard = memo(({ item, width, onPress }: SonglistCardProps) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={{ width, marginBottom: 16 }}>
      <Cover title={item.name} url={item.img} seed={item.id} size={width} radius={18} />
      <Text
        size={13.5}
        color={palette.text}
        style={{ fontWeight: '700', marginTop: 8, lineHeight: 19 }}
        numberOfLines={2}
      >{item.name}</Text>
      <Text size={11} color={palette.muted} style={{ marginTop: 2 }} numberOfLines={1}>
        {[item.author, item.play_count ? `${item.play_count} 播放` : ''].filter(Boolean).join(' · ')}
      </Text>
    </TouchableOpacity>
  )
})

SonglistCard.displayName = 'SonglistCard'

export const SearchScreen = memo(() => {
  const palette = useNextPalette()
  const { width: windowWidth } = useWindowDimensions()
  const sources = useSourceList()
  const sourceName = useSourceName()
  const playMusicInfo = usePlayMusicInfo()
  const isPlaying = useIsPlay()

  const [source, setSource] = useState<SearchSource>('all')
  const [query, setQuery] = useState('')
  const [submittedWord, setSubmittedWord] = useState('')
  const [searchNonce, setSearchNonce] = useState(0)
  const [type, setType] = useState<SearchType>('music')
  const [musicResults, setMusicResults] = useState<LX.Music.MusicInfoOnline[]>([])
  const [songlistResults, setSonglistResults] = useState<ListInfoItem[]>([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [history, setHistory] = useState<string[]>([])
  const [hotWords, setHotWords] = useState<string[]>([])

  const [menuMusic, setMenuMusic] = useState<AnyMusic | null>(null)
  const [detail, setDetail] = useState<OnlineDetailTarget | null>(null)
  const addModalRef = useRef<MusicAddModalType>(null)
  const requestRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const musicLenRef = useRef(0)
  const songlistLenRef = useRef(0)

  const sourceOptions = useMemo(() => {
    return [{ id: 'all' as const, name: sourceName('all') || '聚合' }, ...sources]
  }, [sourceName, sources])

  const searched = submittedWord !== ''
  const cardWidth = Math.max(120, Math.floor((windowWidth - 32 - 12) / 2))

  const currentId = useMemo(() => {
    const current = playMusicInfo.musicInfo
    if (!current) return null
    return 'progress' in current ? current.metadata.musicInfo.id : current.id
  }, [playMusicInfo])

  const refreshHistory = useCallback(async() => {
    try {
      const list = await getSearchHistory()
      setHistory([...list])
    } catch (err) {
      console.log(err)
    }
  }, [])

  const refreshHotWords = useCallback(async(targetSource: SearchSource) => {
    try {
      const list = await getHotSearchList(targetSource)
      setHotWords(list.slice(0, 12))
    } catch (err) {
      console.log(err)
      setHotWords([])
    }
  }, [])

  useEffect(() => {
    void refreshHistory()
  }, [refreshHistory])

  useEffect(() => {
    void refreshHotWords(source)
  }, [source, refreshHotWords])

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

  const loadResults = useCallback(async(word: string, searchType: SearchType, searchSource: SearchSource, pageNum: number, append: boolean) => {
    if (append && loadingMoreRef.current) return
    const requestId = append ? requestRef.current : ++requestRef.current
    if (append) {
      loadingMoreRef.current = true
      setLoadingMore(true)
      setError(null)
    } else {
      setLoading(true)
      loadingMoreRef.current = false
      setLoadingMore(false)
      setError(null)
      setPage(0)
      setHasMore(false)
      setMusicResults([])
      setSonglistResults([])
      musicLenRef.current = 0
      songlistLenRef.current = 0
    }
    try {
      if (searchType === 'music') {
        const list = await searchMusic(word, pageNum, searchSource)
        if (requestId !== requestRef.current) return
        const prevLen = append ? musicLenRef.current : 0
        const next = list
        setMusicResults(next)
        musicLenRef.current = next.length
        setPage(pageNum)
        setHasMore(next.length > prevLen)
      } else {
        const list = await searchSonglist(word, pageNum, searchSource)
        if (requestId !== requestRef.current) return
        const prevLen = append ? songlistLenRef.current : 0
        setSonglistResults(list)
        songlistLenRef.current = list.length
        setPage(pageNum)
        setHasMore(list.length > prevLen)
      }
    } catch (err) {
      console.log(err)
      if (requestId !== requestRef.current) return
      setError('搜索失败，请稍后重试')
    } finally {
      if (requestId === requestRef.current) {
        if (append) {
          loadingMoreRef.current = false
          setLoadingMore(false)
        } else {
          setLoading(false)
        }
      }
    }
  }, [])

  useEffect(() => {
    if (!submittedWord) {
      requestRef.current++
      loadingMoreRef.current = false
      setLoading(false)
      setLoadingMore(false)
      setError(null)
      setPage(0)
      setHasMore(false)
      setMusicResults([])
      setSonglistResults([])
      musicLenRef.current = 0
      songlistLenRef.current = 0
      return
    }
    void loadResults(submittedWord, type, source, 1, false)
    return () => {
      requestRef.current++
      loadingMoreRef.current = false
    }
  }, [submittedWord, type, source, searchNonce, loadResults])

  const runSearch = useCallback((word?: string) => {
    const q = (word ?? query).trim()
    if (!q) {
      return
    }
    Keyboard.dismiss()
    setQuery(q)
    setSubmittedWord(q)
    setSearchNonce(v => v + 1)
    void recordHistory(q)
  }, [query, recordHistory])

  const handleClear = () => {
    setQuery('')
    setSubmittedWord('')
    setError(null)
    setPage(0)
    setHasMore(false)
    setMusicResults([])
    setSonglistResults([])
    musicLenRef.current = 0
    songlistLenRef.current = 0
  }

  const handleRemoveHistory = (index: number) => {
    removeHistoryWord(index)
    setHistory(prev => prev.filter((_, idx) => idx !== index))
  }

  const handleClearHistory = () => {
    clearHistoryList()
    setHistory([])
  }

  const handleLoadMore = () => {
    if (!hasMore || loading || loadingMore || !submittedWord) return
    void loadResults(submittedWord, type, source, page + 1, true)
  }

  useBackHandler(useCallback(() => {
    if (detail) {
      setDetail(null)
      return true
    }
    return false
  }, [detail]))

  const musicFooter = (
    <View style={{ alignItems: 'center', paddingVertical: 16 }}>
      {loadingMore
        ? <Text size={12} color={palette.muted}>正在加载…</Text>
        : error && musicResults.length
          ? (
              <>
                <Text size={12} color={palette.danger} style={{ marginBottom: 8 }}>{error}</Text>
                <PillButton label="重试" small onPress={() => { void loadResults(submittedWord, type, source, page + 1, true) }} />
              </>
            )
          : hasMore
            ? <PillButton label="加载更多" small onPress={handleLoadMore} />
            : musicResults.length
              ? <Text size={11.5} color={palette.muted}>已加载 {musicResults.length} 首</Text>
              : null}
    </View>
  )

  const songlistFooter = (
    <View style={{ alignItems: 'center', paddingVertical: 16, width: '100%' }}>
      {loadingMore
        ? <Text size={12} color={palette.muted}>正在加载…</Text>
        : error && songlistResults.length
          ? (
              <>
                <Text size={12} color={palette.danger} style={{ marginBottom: 8 }}>{error}</Text>
                <PillButton label="重试" small onPress={() => { void loadResults(submittedWord, type, source, page + 1, true) }} />
              </>
            )
          : hasMore
            ? <PillButton label="加载更多" small onPress={handleLoadMore} />
            : songlistResults.length
              ? <Text size={11.5} color={palette.muted}>已加载 {songlistResults.length} 个歌单</Text>
              : null}
    </View>
  )

  const renderEmpty = (title: string, retry: () => void) => {
    if (loading) return <EmptyView icon="search-2" title="正在搜索…" />
    if (error) {
      return (
        <View style={{ alignItems: 'center' }}>
          <EmptyView icon="search-2" title="搜索失败" hint={error} style={{ paddingBottom: 8 }} />
          <PillButton label="重试" small onPress={retry} />
        </View>
      )
    }
    return <EmptyView icon="search-2" title={`没有找到「${submittedWord}」相关的${title}`} hint="换个关键词或来源试试" />
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <PageHeader kicker="找歌" title="搜索" />
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          height: 46,
          paddingHorizontal: 12,
          borderRadius: 14,
          backgroundColor: palette.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: palette.border,
        }}>
          <IconButton
            name="search-2"
            size={18}
            color={palette.muted}
            onPress={() => { runSearch() }}
            style={{ width: 28, height: 28 }}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => { runSearch() }}
            placeholder="搜索歌曲、歌手、歌单"
            placeholderTextColor={palette.muted}
            returnKeyType="search"
            autoCorrect={false}
            style={{
              flex: 1,
              height: 44,
              paddingVertical: 0,
              color: palette.text,
              fontSize: 14,
            }}
          />
          {query || searched
            ? <IconButton name="close" size={15} color={palette.muted} onPress={handleClear} style={{ width: 30, height: 30 }} />
            : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingTop: 10, paddingBottom: 4 }}
        >
          {sourceOptions.map(item => (
            <Chip
              key={item.id}
              label={item.name}
              active={source === item.id}
              onPress={() => { setSource(item.id) }}
            />
          ))}
        </ScrollView>
        {searched
          ? <Segmented options={TYPE_OPTIONS} value={type} onChange={setType} style={{ marginTop: 6 }} />
          : null}
      </View>

      {!searched
        ? (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 28 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {history.length
                ? (
                    <>
                      <SectionHead
                        title="搜索历史"
                        right={(
                          <TouchableOpacity activeOpacity={0.7} onPress={handleClearHistory} style={{ paddingVertical: 4, paddingLeft: 8 }}>
                            <Text size={12} color={palette.muted}>清空</Text>
                          </TouchableOpacity>
                        )}
                      />
                      <Card>
                        {history.map((word, index) => (
                          <View key={`${word}_${index}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => { runSearch(word) }}
                              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingLeft: 14 }}
                            >
                              <Icon name="music_time" size={15} color={palette.muted} />
                              <Text size={13.5} color={palette.text} style={{ flex: 1 }} numberOfLines={1}>{word}</Text>
                            </TouchableOpacity>
                            <IconButton
                              name="close"
                              size={13}
                              color={palette.muted}
                              onPress={() => { handleRemoveHistory(index) }}
                              style={{ width: 38, height: 38, marginRight: 4 }}
                            />
                          </View>
                        ))}
                      </Card>
                    </>
                  )
                : null}

              <SectionHead title="热门搜索" subtitle={sourceName(source)} />
              {hotWords.length
                ? (
                    <Card>
                      {hotWords.map((word, index) => (
                        <TouchableOpacity
                          key={`${word}_${index}`}
                          activeOpacity={0.7}
                          onPress={() => { runSearch(word) }}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 14 }}
                        >
                          <Text size={13} color={index < 3 ? palette.accent : palette.muted} style={{ fontWeight: '800', width: 18 }}>{index + 1}</Text>
                          <Text size={13.5} color={palette.text} style={{ flex: 1 }} numberOfLines={1}>{word}</Text>
                          <Icon name="search-2" size={14} color={palette.muted} />
                        </TouchableOpacity>
                      ))}
                    </Card>
                  )
                : <EmptyView icon="search-2" title="暂无热门搜索" style={{ paddingVertical: 24 }} />}
            </ScrollView>
          )
        : null}

      {searched && type === 'music'
        ? (
            <FlatList
              key="music-results"
              style={{ flex: 1 }}
              data={musicResults}
              keyExtractor={(item, index) => `${item.source}_${item.id}_${index}`}
              renderItem={({ item, index }) => {
                const song = viewSong(item)
                return (
                  <SongRow
                    music={item}
                    rank={index + 1}
                    active={item.id === currentId}
                    isPlaying={isPlaying}
                    subtitle={song.singer ? `${song.singer} · ${sourceName(item.source)}` : sourceName(item.source)}
                    onPress={() => { void playOnlineSong(item) }}
                    onMore={() => { setMenuMusic(item) }}
                    compact
                  />
                )
              }}
              ListHeaderComponent={(
                <SectionHead
                  title="单曲"
                  subtitle={loading ? '搜索中…' : `${musicResults.length} 首`}
                  style={{ marginTop: 8 }}
                />
              )}
              ListEmptyComponent={renderEmpty('歌曲', () => { void loadResults(submittedWord, type, source, 1, false) })}
              ListFooterComponent={musicFooter}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.4}
            />
          )
        : null}

      {searched && type === 'songlist'
        ? (
            <FlatList
              key="songlist-results"
              style={{ flex: 1 }}
              data={songlistResults}
              numColumns={2}
              keyExtractor={(item, index) => `${item.source}_${item.id}_${index}`}
              columnWrapperStyle={{ gap: 12 }}
              renderItem={({ item }) => (
                <SonglistCard
                  item={item}
                  width={cardWidth}
                  onPress={() => {
                    setDetail({
                      type: 'onlinePlaylist',
                      source: item.source,
                      id: item.id,
                      name: item.name,
                      img: item.img,
                      author: item.author,
                      playCount: item.play_count,
                    })
                  }}
                />
              )}
              ListHeaderComponent={(
                <SectionHead
                  title="歌单"
                  subtitle={loading ? '搜索中…' : `${songlistResults.length} 个`}
                  style={{ marginTop: 8 }}
                />
              )}
              ListEmptyComponent={renderEmpty('歌单', () => { void loadResults(submittedWord, type, source, 1, false) })}
              ListFooterComponent={songlistFooter}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.4}
            />
          )
        : null}

      <SongMenuSheet
        music={menuMusic}
        listId=""
        onClose={() => { setMenuMusic(null) }}
        onAddToPlaylist={(song) => {
          addModalRef.current?.show({ musicInfo: song, listId: '', isMove: false })
        }}
      />
      <MusicAddModal ref={addModalRef} />

      {detail
        ? <OnlineDetailOverlay target={detail} onClose={() => { setDetail(null) }} />
        : null}
    </View>
  )
})

SearchScreen.displayName = 'SearchScreen'
