import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { getListDetail as getBoardDetail } from '@/core/leaderboard'
import { getListDetail as getSonglistDetail } from '@/core/songlist'
import { useMyList } from '@/store/list/hook'
import { usePlayMusicInfo, useIsPlay } from '@/store/player/hook'
import { toast } from '@/utils/tools'
import { Cover } from '../components/Cover'
import { SongRow } from '../components/SongRow'
import { SongMenuSheet } from '../components/SongMenuSheet'
import { EmptyView, IconButton, PillButton } from '../components/Basic'
import { useNextPalette } from '../theme'
import { formatCount, normalizeSong } from '../utils'
import {
  collectBoard,
  collectSonglist,
  isBoardCollected,
  isSonglistCollected,
  playBoardAll,
  playOnlineSong,
  playSonglistAll,
} from '../actions'
import { useSourceName } from '../hooks'

export interface OnlineDetailOverlayProps {
  target: {
    type: 'onlinePlaylist' | 'board'
    source: LX.OnlineSource
    id: string
    name: string
    img?: string
    author?: string
    playCount?: string | number
    total?: number
  }
  onClose: () => void
  onOpenAddToPlaylist?: (song: LX.Music.MusicInfo) => void
}

export type OnlineDetailTarget = OnlineDetailOverlayProps['target']

interface DetailMeta {
  name?: string
  img?: string
  author?: string
  play_count?: string
}

interface DetailPage {
  list: LX.Music.MusicInfoOnline[]
  page: number
  maxPage: number
  total: number
  info: DetailMeta | null
}

const fetchDetailPage = async(target: OnlineDetailOverlayProps['target'], page: number): Promise<DetailPage> => {
  if (target.type === 'board') {
    const res = await getBoardDetail(target.id, page)
    return {
      list: res.list,
      page: res.page,
      maxPage: res.maxPage,
      total: res.total,
      info: null,
    }
  }
  const res = await getSonglistDetail(target.id, target.source, page)
  return {
    list: res.list,
    page: res.page,
    maxPage: res.maxPage,
    total: res.total,
    info: res.info ?? null,
  }
}

const LoadingBlock = ({ label }: { label: string }) => {
  const palette = useNextPalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 26 }}>
      <ActivityIndicator size="small" color={palette.accent} />
      <Text size={12.5} color={palette.muted}>{label}</Text>
    </View>
  )
}

const pickText = (...values: Array<string | null | undefined>): string | undefined => {
  for (const value of values) {
    if (value != null && value !== '') return value
  }
  return undefined
}

export const OnlineDetailOverlay = memo(({ target, onClose, onOpenAddToPlaylist }: OnlineDetailOverlayProps) => {
  const palette = useNextPalette()
  const sourceName = useSourceName()
  const myList = useMyList()
  const playMusicInfo = usePlayMusicInfo()
  const isPlaying = useIsPlay()
  const currentMusic = playMusicInfo.musicInfo
  const currentSong = currentMusic ? normalizeSong(currentMusic) : null

  const [songs, setSongs] = useState<LX.Music.MusicInfoOnline[]>([])
  const [page, setPage] = useState(0)
  const [maxPage, setMaxPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [info, setInfo] = useState<DetailMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryTick, setRetryTick] = useState(0)
  const [collecting, setCollecting] = useState(false)
  const [menuMusic, setMenuMusic] = useState<LX.Music.MusicInfoOnline | null>(null)

  const requestRef = useRef(0)
  const addModalRef = useRef<MusicAddModalType>(null)

  const collected = useMemo(() => {
    if (target.type === 'board') return isBoardCollected(target.id)
    return isSonglistCollected(target.source, target.id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myList, target.type, target.source, target.id])

  const name = pickText(target.name, info?.name) ?? (target.type === 'board' ? '排行榜' : '歌单')
  const img = pickText(target.img, info?.img)
  const author = pickText(target.author, info?.author)
  const playCount = target.playCount ?? info?.play_count
  const totalCount = total || (target.total ?? 0) || songs.length

  useEffect(() => {
    const requestId = ++requestRef.current
    let cancelled = false
    setSongs([])
    setPage(0)
    setMaxPage(0)
    setTotal(0)
    setInfo(null)
    setError(null)
    setLoading(true)
    setLoadingMore(false)
    setMenuMusic(null)

    const load = async() => {
      try {
        const res = await fetchDetailPage(target, 1)
        if (cancelled || requestId !== requestRef.current) return
        setSongs(res.list)
        setPage(res.page || 1)
        setMaxPage(res.maxPage || 1)
        setTotal(res.total || res.list.length)
        if (res.info) setInfo(res.info)
      } catch (err) {
        console.log(err)
        if (!cancelled && requestId === requestRef.current) setError('加载失败，请稍后重试')
      } finally {
        if (!cancelled && requestId === requestRef.current) setLoading(false)
      }
    }
    void load()

    return () => {
      cancelled = true
      requestRef.current++
    }
  }, [target.type, target.source, target.id, retryTick])

  const handleLoadMore = async() => {
    if (loading || loadingMore || page >= maxPage) return
    const requestId = requestRef.current
    const nextPage = page + 1
    setLoadingMore(true)
    try {
      const res = await fetchDetailPage(target, nextPage)
      if (requestId !== requestRef.current) return
      setSongs(prev => [...prev, ...res.list])
      setPage(res.page || nextPage)
      setMaxPage(res.maxPage || maxPage)
      setTotal(res.total || total)
    } catch (err) {
      console.log(err)
      if (requestId === requestRef.current) toast('加载更多失败，请稍后重试')
    } finally {
      if (requestId === requestRef.current) setLoadingMore(false)
    }
  }

  const handlePlayAll = () => {
    if (!songs.length) {
      toast('还没有加载到歌曲')
      return
    }
    if (target.type === 'board') {
      void playBoardAll(target.id, songs, 0)
    } else {
      void playSonglistAll(target.source, target.id, songs, 0)
    }
  }

  const handleCollect = async() => {
    if (collecting) return
    setCollecting(true)
    try {
      if (target.type === 'board') {
        await collectBoard(target.id, name, target.source)
      } else {
        await collectSonglist(target.source, target.id, name)
      }
    } catch (err) {
      console.log(err)
      toast('操作失败，请稍后重试')
    } finally {
      setCollecting(false)
    }
  }

  const handleAddToPlaylist = useCallback((song: LX.Music.MusicInfo) => {
    if (onOpenAddToPlaylist) {
      onOpenAddToPlaylist(song)
      return
    }
    addModalRef.current?.show({ musicInfo: song, listId: '', isMove: false })
  }, [onOpenAddToPlaylist])

  const metaParts: string[] = []
  if (target.type === 'board') {
    metaParts.push(sourceName(target.source))
  } else {
    if (author) metaParts.push(author)
    if (playCount != null && playCount !== '') metaParts.push(`${formatCount(playCount)} 播放`)
  }
  if (totalCount > 0) metaParts.push(`共 ${totalCount} 首`)
  const metaText = metaParts.join(' · ')

  const header = (
    <View>
      <View style={{ flexDirection: 'row', gap: 14, paddingTop: 6, marginBottom: 16 }}>
        <Cover title={name} url={img} seed={`${target.source}_${target.id}`} size={104} radius={24} />
        <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
          <Text size={20} color={palette.text} style={{ fontWeight: '800' }} numberOfLines={2}>{name}</Text>
          {metaText ? (
            <Text size={11.5} color={palette.muted} style={{ marginTop: 6, lineHeight: 17 }} numberOfLines={2}>{metaText}</Text>
          ) : null}
          <Text size={11} color={palette.muted} style={{ marginTop: 4 }}>
            {loading ? '加载中…' : `已加载 ${songs.length} 首`}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <PillButton
          label="播放全部"
          icon="play"
          kind="primary"
          onPress={handlePlayAll}
          disabled={loading && !songs.length}
          style={{ flex: 1 }}
        />
        <PillButton
          label={collected ? '已收藏' : '收藏'}
          icon="love"
          active={collected}
          onPress={() => { void handleCollect() }}
          disabled={collecting}
        />
      </View>
    </View>
  )

  const emptyComponent = loading
    ? <LoadingBlock label="加载歌曲中…" />
    : error
      ? (
          <View style={{ alignItems: 'center', paddingVertical: 28 }}>
            <EmptyView icon="help" title={error} style={{ paddingVertical: 8 }} />
            <PillButton label="重试" icon="list-loop" small onPress={() => { setRetryTick(v => v + 1) }} />
          </View>
        )
      : <EmptyView icon="album" title="暂时没有歌曲" />

  const footer = loadingMore
    ? <LoadingBlock label="加载更多…" />
    : songs.length > 0 && page < maxPage
      ? (
          <View style={{ alignItems: 'center', paddingVertical: 14 }}>
            <PillButton label="加载更多" small onPress={() => { void handleLoadMore() }} disabled={loading} />
          </View>
        )
      : songs.length > 0
        ? <Text size={11.5} color={palette.muted} style={{ textAlign: 'center', paddingVertical: 16 }}>已经到底了</Text>
        : null

  return (
    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: palette.bg, zIndex: 30 }]}>
      <View style={{
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        gap: 6,
      }}>
        <IconButton
          name="chevron-left"
          size={24}
          color={palette.text}
          onPress={onClose}
          style={{ width: 40, height: 40 }}
        />
        <Text size={15} color={palette.text} style={{ flex: 1, textAlign: 'center', fontWeight: '800' }} numberOfLines={1}>
          {target.type === 'board' ? '排行榜' : '歌单'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={songs}
        keyExtractor={(item, index) => `${item.id}_${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyComponent}
        ListFooterComponent={footer}
        renderItem={({ item, index }) => {
          const active = !!currentSong && currentSong.id === item.id && currentSong.source === item.source
          return (
            <SongRow
              music={item}
              rank={index + 1}
              active={active}
              isPlaying={isPlaying}
              onPress={() => { void playOnlineSong(item) }}
              onMore={() => { setMenuMusic(item) }}
              compact
            />
          )
        }}
      />

      <SongMenuSheet
        music={menuMusic}
        listId={null}
        onClose={() => { setMenuMusic(null) }}
        onAddToPlaylist={handleAddToPlaylist}
      />
      <MusicAddModal ref={addModalRef} />
    </View>
  )
})

OnlineDetailOverlay.displayName = 'OnlineDetailOverlay'
