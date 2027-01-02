import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import MusicMultiAddModal, { type MusicMultiAddModalType } from '@/components/MusicMultiAddModal'
import ListNameEdit, { type ListNameEditType } from '@/screens/Home/Views/Mylist/MyList/ListNameEdit'
import ListMusicSort, { type ListMusicSortType } from '@/screens/Home/Views/Mylist/MyList/ListMusicSort'
import DuplicateMusic, { type DuplicateMusicType } from '@/screens/Home/Views/Mylist/MyList/DuplicateMusic'
import ListImportExport, { type ListImportExportType } from '@/screens/Home/Views/Mylist/MyList/ListImportExport'
import { handleRemove, handleSync } from '@/screens/Home/Views/Mylist/MyList/listAction'
import { LIST_IDS } from '@/config/constant'
import { playList } from '@/core/player/player'
import { useMyList } from '@/store/list/hook'
import { usePlayMusicInfo, useIsPlay } from '@/store/player/hook'
import { useSettingValue } from '@/store/setting/hook'
import { confirmDialog, toast } from '@/utils/tools'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { BottomSheet } from '../components/BottomSheet'
import { Cover } from '../components/Cover'
import { SongMenuSheet } from '../components/SongMenuSheet'
import { SongRow } from '../components/SongRow'
import {
  Card,
  Divider,
  EmptyView,
  IconButton,
  MenuRow,
  PageHeader,
  PillButton,
  RoundButton,
  SectionHead,
  type IconName,
} from '../components/Basic'
import { useListCounts, useListSongs, useSourceName } from '../hooks'
import { addLater, removeSongsFromPlaylist } from '../actions'
import { useNextPalette, cardShadow } from '../theme'
import type { PlaylistKind, SubPageKey } from '../types'

interface QuickCardProps {
  icon: IconName
  iconBg: string
  iconColor: string
  title: string
  subtitle: string
  width: number
  dashed?: boolean
  onPress: () => void
}

const QuickCard = memo(({ icon, iconBg, iconColor, title, subtitle, width, dashed, onPress }: QuickCardProps) => {
  const palette = useNextPalette()
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={{
        width,
        minHeight: 78,
        padding: 12,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: dashed ? 'transparent' : palette.surface,
        borderWidth: dashed ? 1 : StyleSheet.hairlineWidth,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: dashed ? palette.borderStrong : palette.border,
      }}
    >
      <View style={{
        width: 44,
        height: 44,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: iconBg,
      }}>
        <Icon name={icon} size={22} color={iconColor} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text size={14} color={palette.text} style={{ fontWeight: '700' }} numberOfLines={1}>{title}</Text>
        <Text size={11} color={palette.muted} style={{ marginTop: 3 }} numberOfLines={1}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  )
})

QuickCard.displayName = 'QuickCard'

interface PlaylistCardProps {
  id: string
  name: string
  subtitle: string
  width: number
  onPress: () => void
  onMenu: () => void
}

const PlaylistCard = memo(({ id, name, subtitle, width, onPress, onMenu }: PlaylistCardProps) => {
  const palette = useNextPalette()
  return (
    <View style={{ width }}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <Cover title={name} seed={id} size={width} radius={18} />
        <Text
          size={13.5}
          color={palette.text}
          style={{ fontWeight: '700', marginTop: 8, lineHeight: 19 }}
          numberOfLines={2}
        >{name}</Text>
        <Text
          size={11}
          color={palette.muted}
          style={{ marginTop: 2 }}
          numberOfLines={1}
        >{subtitle}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onMenu}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 30,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.overlay,
        }}
      >
        <Icon name="dots-vertical" size={17} color="#ffffff" />
      </TouchableOpacity>
    </View>
  )
})

PlaylistCard.displayName = 'PlaylistCard'

export interface PlaylistScreenProps {
  onOpenSub: (key: SubPageKey) => void
}

interface LocalDetailState {
  listId: string
  kind: PlaylistKind
}

export const PlaylistScreen = memo(({ onOpenSub }: PlaylistScreenProps) => {
  const palette = useNextPalette()
  const { width: windowWidth } = useWindowDimensions()
  const lists = useMyList()
  const localListId = useSettingValue('localMusic.listId')
  const sourceName = useSourceName()
  const playMusicInfo = usePlayMusicInfo()
  const isPlaying = useIsPlay()

  const listNameEditRef = useRef<ListNameEditType>(null)
  const listMusicSortRef = useRef<ListMusicSortType>(null)
  const duplicateMusicRef = useRef<DuplicateMusicType>(null)
  const listImportExportRef = useRef<ListImportExportType>(null)
  const musicAddModalRef = useRef<MusicAddModalType>(null)
  const musicMultiAddModalRef = useRef<MusicMultiAddModalType>(null)

  const [detail, setDetail] = useState<LocalDetailState | null>(null)
  const [multiMode, setMultiMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [menuMusic, setMenuMusic] = useState<LX.Music.MusicInfo | null>(null)
  const [menuList, setMenuList] = useState<LX.List.UserListInfo | null>(null)

  const { songs, loading } = useListSongs(detail?.listId ?? null)

  const userLists = useMemo(() => {
    return (lists.slice(2) as LX.List.UserListInfo[]).filter(list => list.id !== localListId)
  }, [lists, localListId])

  const hasLocalList = !!localListId && lists.some(list => list.id === localListId)

  const countIds = useMemo(() => {
    const ids: string[] = [LIST_IDS.DEFAULT, LIST_IDS.LOVE]
    if (localListId) ids.push(localListId)
    for (const list of userLists) ids.push(list.id)
    return ids
  }, [localListId, userLists])
  const counts = useListCounts(countIds)

  const quickWidth = Math.max(120, Math.floor((windowWidth - 32 - 10) / 2))
  const playlistWidth = Math.max(120, Math.floor((windowWidth - 32 - 12) / 2))

  const detailListInfo = detail?.kind === 'user'
    ? userLists.find(list => list.id === detail.listId) ?? null
    : null

  const detailName = detail
    ? detail.kind === 'user'
      ? detailListInfo?.name ?? '歌单'
      : detail.kind === 'local'
        ? '本地音乐'
        : detail.kind === 'love'
          ? (lists[1]?.name ?? '我的收藏')
          : (lists[0]?.name ?? '试听列表')
    : ''

  const detailMeta = detail
    ? detail.kind === 'user'
      ? `${songs.length} 首 · ${detailListInfo?.source ? `同步自 ${sourceName(detailListInfo.source)}` : '自建歌单'}`
      : detail.kind === 'local'
        ? `${songs.length} 首 · 本地文件夹`
        : detail.kind === 'love'
          ? `${songs.length} 首 · 我喜欢的音乐`
          : `${songs.length} 首 · 默认列表`
    : ''

  const currentId = useMemo(() => {
    const current = playMusicInfo.musicInfo
    if (!current) return null
    return 'progress' in current ? current.metadata.musicInfo.id : current.id
  }, [playMusicInfo])

  const selectedSongs = useMemo(() => {
    return songs.filter(song => selectedIds.includes(song.id))
  }, [songs, selectedIds])

  useEffect(() => {
    if (!detail) return
    if (detail.kind !== 'user' && detail.kind !== 'local') return
    if (lists.some(list => list.id === detail.listId)) return
    setDetail(null)
    setMultiMode(false)
    setSelectedIds([])
    setMenuMusic(null)
  }, [lists, detail])

  const handleBack = useCallback(() => {
    if (multiMode) {
      setMultiMode(false)
      setSelectedIds([])
      return true
    }
    if (detail) {
      setDetail(null)
      setMultiMode(false)
      setSelectedIds([])
      setMenuMusic(null)
      return true
    }
    return false
  }, [multiMode, detail])

  useBackHandler(handleBack)

  const handleCreateList = () => {
    listNameEditRef.current?.showCreate(0)
  }

  const openDetail = (listId: string, kind: PlaylistKind) => {
    setDetail({ listId, kind })
    setMultiMode(false)
    setSelectedIds([])
    setMenuMusic(null)
  }

  const closeDetail = () => {
    setDetail(null)
    setMultiMode(false)
    setSelectedIds([])
    setMenuMusic(null)
  }

  const handlePlayAll = () => {
    if (!detail) return
    if (!songs.length) {
      toast('这个列表还没有歌曲')
      return
    }
    void playList(detail.listId, 0)
  }

  const handleRowPress = (song: LX.Music.MusicInfo, index: number) => {
    if (!detail) return
    if (multiMode) {
      setSelectedIds(prev => prev.includes(song.id) ? prev.filter(id => id !== song.id) : [...prev, song.id])
      return
    }
    void playList(detail.listId, index)
  }

  const handleRowLongPress = (song: LX.Music.MusicInfo) => {
    if (!multiMode) setMultiMode(true)
    setSelectedIds(prev => prev.includes(song.id) ? prev : [...prev, song.id])
  }

  const toggleMultiMode = () => {
    if (multiMode) {
      setMultiMode(false)
      setSelectedIds([])
      return
    }
    setMultiMode(true)
  }

  const exitMulti = () => {
    setMultiMode(false)
    setSelectedIds([])
  }

  const handleMultiLater = () => {
    if (!detail || !selectedSongs.length) return
    addLater(selectedSongs, detail.listId)
    exitMulti()
  }

  const handleMultiAdd = () => {
    if (!detail || !selectedSongs.length) return
    musicMultiAddModalRef.current?.show({ selectedList: selectedSongs, listId: detail.listId, isMove: false })
  }

  const handleMultiRemove = async() => {
    if (!detail || !selectedSongs.length) return
    const confirm = await confirmDialog({
      message: `确定从列表移除选中的 ${selectedSongs.length} 首歌曲吗？`,
      cancelButtonText: global.i18n.t('cancel_button_text_2'),
      confirmButtonText: '移除',
    })
    if (!confirm) return
    await removeSongsFromPlaylist(detail.listId, selectedSongs.map(song => song.id))
    exitMulti()
  }

  const handleRemoveSong = async() => {
    if (!detail || !menuMusic) return
    const listId = detail.listId
    const songId = menuMusic.id
    const songName = menuMusic.name
    const confirm = await confirmDialog({
      message: `确定从列表移除「${songName}」吗？`,
      cancelButtonText: global.i18n.t('cancel_button_text_2'),
      confirmButtonText: '移除',
    })
    if (!confirm) return
    await removeSongsFromPlaylist(listId, [songId])
  }

  const handleAddToPlaylist = (song: LX.Music.MusicInfo) => {
    if (!detail) return
    musicAddModalRef.current?.show({ musicInfo: song, listId: detail.listId, isMove: false })
  }

  const closeMenuThen = (callback: () => void) => {
    setMenuList(null)
    requestAnimationFrame(callback)
  }

  const handleMenuRename = () => {
    if (!menuList) return
    const listInfo = menuList
    closeMenuThen(() => { listNameEditRef.current?.show(listInfo) })
  }

  const handleMenuSort = () => {
    if (!menuList) return
    const listInfo = menuList
    closeMenuThen(() => { listMusicSortRef.current?.show(listInfo) })
  }

  const handleMenuDuplicate = () => {
    if (!menuList) return
    const listInfo = menuList
    closeMenuThen(() => { duplicateMusicRef.current?.show(listInfo) })
  }

  const handleMenuImport = () => {
    if (!menuList) return
    const listInfo = menuList
    const index = lists.slice(2).findIndex(list => list.id === listInfo.id)
    if (index < 0) return
    closeMenuThen(() => { listImportExportRef.current?.import(listInfo, index) })
  }

  const handleMenuExport = () => {
    if (!menuList) return
    const listInfo = menuList
    const index = lists.slice(2).findIndex(list => list.id === listInfo.id)
    if (index < 0) return
    closeMenuThen(() => { listImportExportRef.current?.export(listInfo, index) })
  }

  const handleMenuSync = () => {
    if (!menuList?.source) return
    const listInfo = menuList
    closeMenuThen(() => { handleSync(listInfo) })
  }

  const handleMenuRemove = () => {
    if (!menuList) return
    const listInfo = menuList
    closeMenuThen(() => { handleRemove(listInfo) })
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          kicker="我的音乐库"
          title="歌单"
          right={<RoundButton name="add-music" onPress={handleCreateList} />}
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <QuickCard
            icon="list-order"
            iconBg={palette.accent}
            iconColor={palette.onAccent}
            title="试听列表"
            subtitle={`${counts[LIST_IDS.DEFAULT] ?? 0} 首 · 默认列表`}
            width={quickWidth}
            onPress={() => { openDetail(LIST_IDS.DEFAULT, 'default') }}
          />
          <QuickCard
            icon="love"
            iconBg={palette.danger}
            iconColor="#ffffff"
            title="我的收藏"
            subtitle={`${counts[LIST_IDS.LOVE] ?? 0} 首 · 我喜欢的音乐`}
            width={quickWidth}
            onPress={() => { openDetail(LIST_IDS.LOVE, 'love') }}
          />
          <QuickCard
            icon="sd-card"
            iconBg={palette.success}
            iconColor="#ffffff"
            title="本地音乐"
            subtitle={hasLocalList ? `${counts[localListId] ?? 0} 首 · 本地文件夹` : '去扫描本地音乐'}
            width={quickWidth}
            onPress={() => {
              if (hasLocalList) openDetail(localListId, 'local')
              else onOpenSub('localManage')
            }}
          />
          <QuickCard
            icon="add-music"
            iconBg={palette.accentSoft}
            iconColor={palette.accent}
            title="新建歌单"
            subtitle="整理喜欢的歌曲"
            width={quickWidth}
            dashed
            onPress={handleCreateList}
          />
        </View>

        <SectionHead
          title="我的歌单"
          right={<Text size={11.5} color={palette.muted}>{`${userLists.length} 个`}</Text>}
        />
        {userLists.length
          ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, columnGap: 12, paddingBottom: 8 }}>
                {userLists.map(list => (
                  <PlaylistCard
                    key={list.id}
                    id={list.id}
                    name={list.name}
                    subtitle={`${counts[list.id] ?? 0} 首 · ${list.source ? `同步自 ${sourceName(list.source)}` : '自建歌单'}`}
                    width={playlistWidth}
                    onPress={() => { openDetail(list.id, 'user') }}
                    onMenu={() => { setMenuList(list) }}
                  />
                ))}
              </View>
            )
          : (
              <EmptyView
                icon="album"
                title="还没有自建歌单"
                hint="点右上角 + 新建一个歌单，整理喜欢的歌曲"
                style={{ paddingVertical: 28 }}
              />
            )}
      </ScrollView>

      {detail
        ? (
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: palette.bg, zIndex: 20 }]}>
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
                  onPress={closeDetail}
                  style={{ width: 40, height: 40 }}
                />
                <Text
                  size={15}
                  color={palette.text}
                  style={{ flex: 1, textAlign: 'center', fontWeight: '800' }}
                  numberOfLines={1}
                >{detail.kind === 'user' ? '歌单' : '我的列表'}</Text>
                {detail.kind === 'user' && detailListInfo
                  ? (
                      <IconButton
                        name="dots-vertical"
                        size={20}
                        color={palette.text}
                        onPress={() => { setMenuList(detailListInfo) }}
                        style={{ width: 40, height: 40 }}
                      />
                    )
                  : <View style={{ width: 40 }} />}
              </View>

              <FlatList
                style={{ flex: 1 }}
                data={songs}
                keyExtractor={item => item.id}
                renderItem={({ item, index }) => (
                  <SongRow
                    music={item}
                    rank={index + 1}
                    active={item.id === currentId}
                    isPlaying={isPlaying}
                    selectable={multiMode}
                    selected={selectedIds.includes(item.id)}
                    onPress={() => { handleRowPress(item, index) }}
                    onLongPress={() => { handleRowLongPress(item) }}
                    onMore={() => { setMenuMusic(item) }}
                    compact
                  />
                )}
                extraData={{ multiMode, selectedIds, currentId, isPlaying }}
                ListHeaderComponent={(
                  <View style={{ paddingTop: 4, paddingBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                      <Cover title={detailName} seed={detail.listId} size={92} radius={22} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          size={22}
                          color={palette.text}
                          style={{ fontWeight: '800', letterSpacing: -0.2, lineHeight: 28 }}
                          numberOfLines={2}
                        >{detailName}</Text>
                        <Text
                          size={12}
                          color={palette.muted}
                          style={{ marginTop: 4, lineHeight: 17 }}
                          numberOfLines={2}
                        >{detailMeta}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <PillButton
                        label="播放全部"
                        icon="play"
                        kind="primary"
                        onPress={handlePlayAll}
                        style={{ flex: 1, minWidth: 128 }}
                      />
                      <PillButton
                        label={multiMode ? '完成' : '多选'}
                        icon={multiMode ? 'checkbox-marked' : 'checkbox-blank-outline'}
                        active={multiMode}
                        onPress={toggleMultiMode}
                      />
                      {detail.kind === 'local'
                        ? (
                            <PillButton
                              label="管理本地音乐"
                              icon="sd-card"
                              onPress={() => { onOpenSub('localManage') }}
                            />
                          )
                        : null}
                      {detail.kind === 'user' && detailListInfo
                        ? (
                            <PillButton
                              label="歌单操作"
                              icon="menu"
                              onPress={() => { setMenuList(detailListInfo) }}
                            />
                          )
                        : null}
                    </View>
                    {detail.kind === 'local'
                      ? (
                          <Text size={11.5} color={palette.muted} style={{ marginTop: 10, lineHeight: 17 }}>
                            重新扫描会覆盖当前本地列表，可在「管理本地音乐」中重新扫描。
                          </Text>
                        )
                      : null}
                  </View>
                )}
                ListEmptyComponent={(
                  <EmptyView
                    icon="album"
                    title={loading ? '正在加载歌曲…' : '这个列表还没有歌曲'}
                    hint={loading ? undefined : '去热门或搜索找些喜欢的歌加进来吧'}
                  />
                )}
                ItemSeparatorComponent={() => (
                  <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.border, marginLeft: 6 }} />
                )}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingTop: 4,
                  paddingBottom: multiMode ? 132 : 30,
                }}
                showsVerticalScrollIndicator={false}
              />

              {multiMode
                ? (
                    <View style={{
                      position: 'absolute',
                      left: 10,
                      right: 10,
                      bottom: 16,
                      zIndex: 6,
                      padding: 10,
                      borderRadius: 18,
                      backgroundColor: palette.surface,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: palette.borderStrong,
                      gap: 8,
                      ...cardShadow(palette.isDark),
                    }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text size={13} color={palette.text} style={{ fontWeight: '700' }}>
                          {`已选 ${selectedSongs.length} 首`}
                        </Text>
                        <PillButton label="取消" small onPress={exitMulti} />
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <PillButton label="稍后播放" small onPress={handleMultiLater} style={{ flex: 1 }} />
                        <PillButton label="加入歌单" small onPress={handleMultiAdd} style={{ flex: 1 }} />
                        <PillButton
                          label="移出"
                          small
                          kind="danger"
                          onPress={() => { void handleMultiRemove() }}
                          style={{ flex: 1 }}
                        />
                      </View>
                    </View>
                  )
                : null}
            </View>
          )
        : null}

      <SongMenuSheet
        music={menuMusic}
        listId={detail?.listId ?? null}
        onClose={() => { setMenuMusic(null) }}
        onAddToPlaylist={detail ? handleAddToPlaylist : undefined}
        onRemove={detail ? handleRemoveSong : undefined}
        removeLabel={detail?.kind === 'user' ? '从歌单移除' : '从列表移除'}
      />

      <BottomSheet
        visible={!!menuList}
        onClose={() => { setMenuList(null) }}
        title="歌单操作"
      >
        <Card>
          <MenuRow icon="menu" title="重命名歌单" subtitle="修改歌单名称" onPress={handleMenuRename} />
          <Divider />
          <MenuRow icon="list-order" title="排序" subtitle="调整歌曲顺序" onPress={handleMenuSort} />
          <Divider />
          <MenuRow icon="search-2" title="查重" subtitle="查找并清理重复歌曲" onPress={handleMenuDuplicate} />
          <Divider />
          <MenuRow icon="download-2" title="导入列表" subtitle="从备份文件导入到该歌单" onPress={handleMenuImport} />
          <Divider />
          <MenuRow icon="share" title="导出列表" subtitle="导出该歌单为备份文件" onPress={handleMenuExport} />
          <Divider />
          <MenuRow
            icon="list-loop"
            title="同步歌单"
            subtitle={menuList?.source ? `从 ${sourceName(menuList.source)} 同步` : '仅收藏的在线歌单支持同步'}
            onPress={menuList?.source ? handleMenuSync : undefined}
            showArrow={!!menuList?.source}
          />
          <Divider />
          <MenuRow
            icon="remove"
            title="删除歌单"
            subtitle="只删除歌单，不删除歌曲文件"
            iconColor={palette.danger}
            onPress={handleMenuRemove}
          />
        </Card>
        <View style={{ height: 8 }} />
      </BottomSheet>

      <ListNameEdit ref={listNameEditRef} />
      <ListMusicSort ref={listMusicSortRef} />
      <DuplicateMusic ref={duplicateMusicRef} />
      <ListImportExport ref={listImportExportRef} />
      <MusicAddModal ref={musicAddModalRef} />
      <MusicMultiAddModal ref={musicMultiAddModalRef} onAdded={exitMulti} />
    </View>
  )
})

PlaylistScreen.displayName = 'PlaylistScreen'
