import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native'
import Text from '@/components/common/Text'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import {
  getBoardsList,
  getListDetail as getBoardDetail,
} from '@/core/leaderboard'
import type { BoardItem } from '@/store/leaderboard/state'
import {
  getList as getSonglists,
  getTags,
  getSortList,
} from '@/core/songlist'
import type { ListInfoItem, TagInfoItem } from '@/store/songlist/state'
import { playOnlineSong } from '../actions'
import { useSourceList, useSourceName } from '../hooks'
import { useNextPalette } from '../theme'
import { Cover } from '../components/Cover'
import { SongRow } from '../components/SongRow'
import { SongMenuSheet } from '../components/SongMenuSheet'
import {
  Chip,
  EmptyView,
  IconButton,
  PageHeader,
  PillButton,
  RoundButton,
  SectionHead,
  Segmented,
} from '../components/Basic'
import { OnlineDetailOverlay, type OnlineDetailTarget } from '../overlays/OnlineDetailOverlay'
import type { AnyMusic } from '../utils'
import type { HotMode } from '../types'

interface BoardCategory {
  label: string
  board: BoardItem
}

const BOARD_RULES: Array<{ label: string, rx: RegExp }> = [
  { label: '热歌', rx: /热歌/ },
  { label: '新歌', rx: /新歌/ },
  { label: '飙升', rx: /飙升/ },
  { label: '华语', rx: /华语|内地|港台|香港|台湾|粤语/ },
  { label: '欧美', rx: /欧美/ },
  { label: '日语', rx: /日语|日本/ },
  { label: '韩语', rx: /韩语|韩国/ },
  { label: '说唱', rx: /说唱/ },
  { label: '电音', rx: /电音|电子/ },
  { label: '民谣', rx: /民谣/ },
  { label: '古风', rx: /古风|国风/ },
  { label: 'ACG', rx: /ACG|动漫/ },
  { label: '摇滚', rx: /摇滚/ },
  { label: '怀旧', rx: /怀旧|经典|80后|90后/ },
]

const EXCLUDE_BOARD_RX = /抖音|快手|DJ|网络|铃声|儿歌|会员|彩铃|网红|直播/

const getBoardScore = (name: string, label: string) => {
  if (name === label || name === `${label}榜`) return 4
  const cleaned = name.replace(/(排行榜|音乐榜|榜单|榜|TOP\d+|TOP500)/gi, '').trim()
  if (cleaned === label) return 3
  if (name.startsWith(label)) return 2
  return 1
}

const buildCategories = (boards: BoardItem[]) => {
  if (!boards.length) return []
  const candidates = boards.filter(b => !EXCLUDE_BOARD_RX.test(b.name))
  const used = new Set<string>()
  const items: BoardCategory[] = []
  for (const rule of BOARD_RULES) {
    let best: BoardItem | null = null
    let bestScore = 0
    for (const board of candidates) {
      if (used.has(board.id) || !rule.rx.test(board.name)) continue
      const score = getBoardScore(board.name, rule.label)
      if (score > bestScore) {
        best = board
        bestScore = score
      }
    }
    if (best) {
      used.add(best.id)
      items.push({ label: rule.label, board: best })
    }
  }
  const preferred = items.find(i => i.label === '热歌')?.board ??
    items.find(i => i.label === '飙升')?.board ??
    candidates[0] ??
    boards[0]
  if (!preferred) return []
  return [{ label: '全部', board: preferred }, ...items]
}

const getHotSortId = (source: LX.OnlineSource) => {
  if (source === 'tx') return '-1'
  const list = getSortList(source)
  if (!list?.length) return ''
  return (list.find(s => s.tid === 'hot') ?? list.find(s => s.tid === 'recommend') ?? list[0]).id
}

const MODE_OPTIONS: Array<{ value: HotMode, label: string }> = [
  { value: 'songs', label: '单曲' },
  { value: 'playlists', label: '歌单' },
  { value: 'boards', label: '排行榜' },
]

interface PlaylistCardProps {
  item: ListInfoItem
  width: number
  onPress: () => void
}

const PlaylistCard = memo(({ item, width, onPress }: PlaylistCardProps) => {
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

PlaylistCard.displayName = 'PlaylistCard'

const BoardRow = memo(({ item, onPress }: { item: BoardItem, onPress: () => void }) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity
      activeOpacity={0.72}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 9,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.border,
      }}
    >
      <Cover title={item.name} seed={item.id} size={54} radius={16} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text size={14} color={palette.text} style={{ fontWeight: '700' }} numberOfLines={1}>{item.name}</Text>
        <Text size={11.5} color={palette.muted} style={{ marginTop: 3 }} numberOfLines={1}>
          点击查看完整榜单
        </Text>
      </View>
      <IconButton name="chevron-right" size={16} color={palette.muted} />
    </TouchableOpacity>
  )
})

BoardRow.displayName = 'BoardRow'

export const HotScreen = memo(() => {
  const palette = useNextPalette()
  const { width: windowWidth } = useWindowDimensions()
  const sources = useSourceList()
  const sourceName = useSourceName()

  const [source, setSource] = useState<LX.OnlineSource>('kw')
  const [mode, setMode] = useState<HotMode>('songs')

  const [boards, setBoards] = useState<BoardItem[]>([])
  const [boardsLoading, setBoardsLoading] = useState(false)
  const [boardsError, setBoardsError] = useState<string | null>(null)

  const [category, setCategory] = useState('全部')
  const [boardSongs, setBoardSongs] = useState<LX.Music.MusicInfoOnline[]>([])
  const [boardPage, setBoardPage] = useState(0)
  const [boardTotal, setBoardTotal] = useState(0)
  const [boardHasMore, setBoardHasMore] = useState(false)
  const [boardLoading, setBoardLoading] = useState(false)
  const [boardLoadingMore, setBoardLoadingMore] = useState(false)
  const [boardError, setBoardError] = useState<string | null>(null)
  const boardRequestRef = useRef(0)
  const boardLoadingMoreRef = useRef(false)

  const [tags, setTags] = useState<TagInfoItem[]>([])
  const [tagState, setTagState] = useState<{ source: LX.OnlineSource, id: string }>({ source: 'kw', id: '' })
  const activeTagId = tagState.source === source ? tagState.id : ''
  const [playlists, setPlaylists] = useState<ListInfoItem[]>([])
  const [plPage, setPlPage] = useState(0)
  const [plHasMore, setPlHasMore] = useState(false)
  const [plLoading, setPlLoading] = useState(false)
  const [plLoadingMore, setPlLoadingMore] = useState(false)
  const [plError, setPlError] = useState<string | null>(null)
  const plRequestRef = useRef(0)
  const plLoadingMoreRef = useRef(false)

  const [detail, setDetail] = useState<OnlineDetailTarget | null>(null)
  const [menuMusic, setMenuMusic] = useState<AnyMusic | null>(null)
  const addModalRef = useRef<MusicAddModalType>(null)

  const categories = useMemo(() => buildCategories(boards), [boards])
  const selectedCategory = useMemo(() => {
    return categories.find(c => c.label === category) ?? categories[0] ?? null
  }, [categories, category])
  const selectedBoardId = selectedCategory?.board.id ?? null

  const sourceLabel = sourceName(source)
  const cardWidth = Math.max(120, Math.floor((windowWidth - 32 - 12) / 2))

  useEffect(() => {
    let cancelled = false
    setBoards([])
    setBoardsLoading(true)
    setBoardsError(null)
    setCategory('全部')
    boardRequestRef.current++
    boardLoadingMoreRef.current = false
    void getBoardsList(source).then(list => {
      if (cancelled) return
      setBoards(list)
    }).catch(err => {
      console.log(err)
      if (!cancelled) setBoardsError('榜单加载失败，请稍后重试')
    }).finally(() => {
      if (!cancelled) setBoardsLoading(false)
    })
    return () => { cancelled = true }
  }, [source])

  const loadBoardSongs = useCallback(async(boardId: string, pageNum: number, append: boolean) => {
    if (append && boardLoadingMoreRef.current) return
    const requestId = append ? boardRequestRef.current : ++boardRequestRef.current
    if (append) {
      boardLoadingMoreRef.current = true
      setBoardLoadingMore(true)
      setBoardError(null)
    } else {
      setBoardLoading(true)
      boardLoadingMoreRef.current = false
      setBoardLoadingMore(false)
      setBoardError(null)
      setBoardSongs([])
      setBoardPage(0)
      setBoardTotal(0)
      setBoardHasMore(false)
    }
    try {
      const result = await getBoardDetail(boardId, pageNum)
      if (requestId !== boardRequestRef.current) return
      setBoardSongs(prev => append ? [...prev, ...result.list] : result.list)
      setBoardPage(pageNum)
      setBoardTotal(result.total || 0)
      setBoardHasMore(result.maxPage ? pageNum < result.maxPage : result.list.length >= result.limit)
    } catch (err) {
      console.log(err)
      if (requestId !== boardRequestRef.current) return
      setBoardError('榜单歌曲加载失败，请稍后重试')
    } finally {
      if (requestId === boardRequestRef.current) {
        if (append) {
          boardLoadingMoreRef.current = false
          setBoardLoadingMore(false)
        } else {
          setBoardLoading(false)
        }
      }
    }
  }, [])

  useEffect(() => {
    if (mode !== 'songs') return
    if (!selectedBoardId) {
      setBoardSongs([])
      setBoardPage(0)
      setBoardTotal(0)
      setBoardHasMore(false)
      setBoardLoading(false)
      setBoardLoadingMore(false)
      setBoardError(null)
      boardLoadingMoreRef.current = false
      return
    }
    void loadBoardSongs(selectedBoardId, 1, false)
    return () => {
      boardRequestRef.current++
      boardLoadingMoreRef.current = false
    }
  }, [mode, selectedBoardId, loadBoardSongs])

  useEffect(() => {
    if (mode !== 'playlists') return
    let cancelled = false
    setTags([])
    void getTags(source).then(info => {
      if (!cancelled) setTags(info.hotTag ?? [])
    }).catch(err => {
      console.log(err)
    })
    return () => { cancelled = true }
  }, [source, mode])

  const loadPlaylists = useCallback(async(pageNum: number, append: boolean) => {
    if (append && plLoadingMoreRef.current) return
    const requestId = append ? plRequestRef.current : ++plRequestRef.current
    if (append) {
      plLoadingMoreRef.current = true
      setPlLoadingMore(true)
      setPlError(null)
    } else {
      setPlLoading(true)
      plLoadingMoreRef.current = false
      setPlLoadingMore(false)
      setPlError(null)
      setPlaylists([])
      setPlPage(0)
      setPlHasMore(false)
    }
    try {
      const result = await getSonglists(source, activeTagId, getHotSortId(source), pageNum)
      if (requestId !== plRequestRef.current) return
      setPlaylists(prev => append ? [...prev, ...result.list] : result.list)
      setPlPage(pageNum)
      setPlHasMore(result.maxPage ? pageNum < result.maxPage : result.list.length >= result.limit)
    } catch (err) {
      console.log(err)
      if (requestId !== plRequestRef.current) return
      setPlError('热门歌单加载失败，请稍后重试')
    } finally {
      if (requestId === plRequestRef.current) {
        if (append) {
          plLoadingMoreRef.current = false
          setPlLoadingMore(false)
        } else {
          setPlLoading(false)
        }
      }
    }
  }, [source, activeTagId])

  useEffect(() => {
    if (mode !== 'playlists') return
    void loadPlaylists(1, false)
    return () => {
      plRequestRef.current++
      plLoadingMoreRef.current = false
    }
  }, [mode, loadPlaylists])

  const handleRefresh = () => {
    if (mode === 'songs') {
      if (selectedBoardId) void loadBoardSongs(selectedBoardId, 1, false)
    } else if (mode === 'playlists') {
      void loadPlaylists(1, false)
    } else {
      setBoards([])
      setBoardsLoading(true)
      setBoardsError(null)
      boardRequestRef.current++
      void getBoardsList(source).then(setBoards).catch(err => {
        console.log(err)
        setBoardsError('榜单加载失败，请稍后重试')
      }).finally(() => { setBoardsLoading(false) })
    }
  }

  useBackHandler(useCallback(() => {
    if (detail) {
      setDetail(null)
      return true
    }
    return false
  }, [detail]))

  const openBoardDetail = (board: BoardItem) => {
    setDetail({ type: 'board', source, id: board.id, name: board.name })
  }

  const songsHeader = (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingBottom: 4 }}
      >
        {categories.map(c => (
          <Chip
            key={c.label}
            label={c.label}
            active={category === c.label}
            onPress={() => { setCategory(c.label) }}
          />
        ))}
      </ScrollView>
      <SectionHead
        title={selectedCategory?.board.name ?? '热门单曲'}
        subtitle={sourceLabel}
        right={selectedCategory
          ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => { openBoardDetail(selectedCategory.board) }}
                style={{ paddingVertical: 4, paddingLeft: 8 }}
              >
                <Text size={12} color={palette.accent} style={{ fontWeight: '700' }}>完整榜单</Text>
              </TouchableOpacity>
            )
          : null}
      />
    </View>
  )

  const songsFooter = (
    <View style={{ alignItems: 'center', paddingVertical: 16 }}>
      {boardLoadingMore
        ? <Text size={12} color={palette.muted}>正在加载…</Text>
        : boardError && boardSongs.length
          ? (
              <>
                <Text size={12} color={palette.danger} style={{ marginBottom: 8 }}>{boardError}</Text>
                <PillButton label="重试" small onPress={() => { if (selectedBoardId) void loadBoardSongs(selectedBoardId, boardPage + 1, true) }} />
              </>
            )
          : boardHasMore
            ? <PillButton label="加载更多" small onPress={() => { if (selectedBoardId) void loadBoardSongs(selectedBoardId, boardPage + 1, true) }} />
            : boardSongs.length
              ? <Text size={11.5} color={palette.muted}>已加载 {boardSongs.length}{boardTotal ? ` / ${boardTotal}` : ''} 首</Text>
              : null}
    </View>
  )

  const playlistsHeader = (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2, paddingBottom: 4 }}
      >
        <Chip
          label="全部"
          active={activeTagId === ''}
          onPress={() => { setTagState({ source, id: '' }) }}
        />
        {tags.map(tag => (
          <Chip
            key={`${tag.parent_id}_${tag.id}`}
            label={tag.name}
            active={activeTagId === String(tag.id)}
            onPress={() => { setTagState({ source, id: String(tag.id) }) }}
          />
        ))}
      </ScrollView>
      <SectionHead title="热门歌单" subtitle={`${sourceLabel} · 最热`} />
    </View>
  )

  const playlistsFooter = (
    <View style={{ alignItems: 'center', paddingVertical: 16, width: '100%' }}>
      {plLoadingMore
        ? <Text size={12} color={palette.muted}>正在加载…</Text>
        : plError && playlists.length
          ? (
              <>
                <Text size={12} color={palette.danger} style={{ marginBottom: 8 }}>{plError}</Text>
                <PillButton label="重试" small onPress={() => { void loadPlaylists(plPage + 1, true) }} />
              </>
            )
          : plHasMore
            ? <PillButton label="加载更多" small onPress={() => { void loadPlaylists(plPage + 1, true) }} />
            : playlists.length
              ? <Text size={11.5} color={palette.muted}>已加载全部 {playlists.length} 个歌单</Text>
              : null}
    </View>
  )

  const boardsHeader = (
    <SectionHead
      title={`${sourceLabel} 排行榜`}
      subtitle={boards.length ? `${boards.length} 个榜单` : ''}
    />
  )

  const renderEmpty = (loading: boolean, error: string | null, emptyTitle: string, loadingTitle = '正在加载…') => {
    if (loading) return <EmptyView icon="album" title={loadingTitle} />
    if (error) {
      return (
        <EmptyView
          icon="album"
          title="加载失败"
          hint={error}
          style={{ paddingBottom: 16 }}
        />
      )
    }
    return <EmptyView icon="album" title={emptyTitle} />
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <PageHeader
          kicker="发现"
          title="热门"
          right={<RoundButton name="download-2" onPress={handleRefresh} />}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
        >
          {sources.map(item => (
            <Chip
              key={item.id}
              label={item.name}
              active={source === item.id}
              onPress={() => { setSource(item.id) }}
            />
          ))}
        </ScrollView>
        <Segmented options={MODE_OPTIONS} value={mode} onChange={setMode} style={{ marginBottom: 6 }} />
      </View>

      {mode === 'songs'
        ? (
            <FlatList
              key="songs"
              style={{ flex: 1 }}
              data={boardSongs}
              keyExtractor={(item, index) => `${item.id}_${index}`}
              renderItem={({ item, index }) => (
                <SongRow
                  music={item}
                  rank={index + 1}
                  onPress={() => { void playOnlineSong(item) }}
                  onMore={() => { setMenuMusic(item) }}
                  compact
                />
              )}
              ListHeaderComponent={songsHeader}
              ListEmptyComponent={renderEmpty(boardsLoading || boardLoading, boardsError ?? boardError, '该来源暂时没有可展示的榜单')}
              ListFooterComponent={songsFooter}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
              onEndReached={() => {
                if (selectedBoardId && boardHasMore && !boardLoadingMore && !boardLoading) void loadBoardSongs(selectedBoardId, boardPage + 1, true)
              }}
              onEndReachedThreshold={0.4}
            />
          )
        : null}

      {mode === 'playlists'
        ? (
            <FlatList
              key="playlists"
              style={{ flex: 1 }}
              data={playlists}
              numColumns={2}
              keyExtractor={item => `${item.source}_${item.id}`}
              columnWrapperStyle={{ gap: 12 }}
              renderItem={({ item }) => (
                <PlaylistCard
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
              ListHeaderComponent={playlistsHeader}
              ListEmptyComponent={renderEmpty(plLoading, plError, '这个分类暂时没有歌单')}
              ListFooterComponent={playlistsFooter}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
              onEndReached={() => {
                if (plHasMore && !plLoadingMore && !plLoading) void loadPlaylists(plPage + 1, true)
              }}
              onEndReachedThreshold={0.4}
            />
          )
        : null}

      {mode === 'boards'
        ? (
            <FlatList
              key="boards"
              style={{ flex: 1 }}
              data={boards}
              keyExtractor={item => item.id}
              renderItem={({ item }) => <BoardRow item={item} onPress={() => { openBoardDetail(item) }} />}
              ListHeaderComponent={boardsHeader}
              ListEmptyComponent={renderEmpty(boardsLoading, boardsError, '这个来源暂时没有排行榜')}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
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

HotScreen.displayName = 'HotScreen'
