import { LIST_IDS } from '@/config/constant'
import settingState from '@/store/setting/state'
import listState from '@/store/list/state'
import {
  addListMusics,
  createList,
  getListMusics,
  removeListMusics,
  setTempList,
} from '@/core/list'
import { playList } from '@/core/player/player'
import { addTempPlayList } from '@/core/player/tempPlayList'
import { getListDetail as getBoardDetail, getListDetailAll as getBoardDetailAll } from '@/core/leaderboard'
import { getListDetail as getSonglistDetail, getListDetailAll as getSonglistDetailAll } from '@/core/songlist'
import syncSourceList from '@/core/syncSourceList'
import { getListMusicSync } from '@/utils/listManage'
import { confirmDialog, toMD5, toast } from '@/utils/tools'

const addLocation = () => settingState.setting['list.addMusicLocationType']

export const playOnlineSong = async(song: LX.Music.MusicInfoOnline) => {
  try {
    await addListMusics(LIST_IDS.DEFAULT, [song], addLocation())
    const list = getListMusicSync(LIST_IDS.DEFAULT)
    const index = list.findIndex(m => m.id === song.id)
    if (index < 0) {
      toast('播放失败：未找到歌曲')
      return
    }
    void playList(LIST_IDS.DEFAULT, index)
  } catch (err) {
    console.log(err)
    toast('播放失败，请稍后重试')
  }
}

export const playBoardAll = async(boardId: string, previewList?: LX.Music.MusicInfoOnline[], index = 0) => {
  const tempId = `board__${boardId}`
  try {
    let list = previewList
    if (!list?.length) list = (await getBoardDetail(boardId, 1)).list
    if (list?.length) {
      await setTempList(tempId, [...list])
      void playList(LIST_IDS.TEMP, index)
    }
    const fullList = await getBoardDetailAll(boardId)
    if (fullList.length && listState.tempListMeta.id === tempId) {
      await setTempList(tempId, [...fullList])
    }
  } catch (err) {
    console.log(err)
    toast('加载榜单失败，请稍后重试')
  }
}

export const playSonglistAll = async(source: LX.OnlineSource, id: string, previewList?: LX.Music.MusicInfoOnline[], index = 0) => {
  const tempId = `${source}__${id}`
  try {
    let list = previewList
    if (!list?.length) list = (await getSonglistDetail(id, source, 1)).list
    if (list?.length) {
      await setTempList(tempId, [...list])
      void playList(LIST_IDS.TEMP, index)
    }
    const fullList = await getSonglistDetailAll(source, id)
    if (fullList.length && listState.tempListMeta.id === tempId) {
      await setTempList(tempId, [...fullList])
    }
  } catch (err) {
    console.log(err)
    toast('加载歌单失败，请稍后重试')
  }
}

export const isBoardCollected = (boardId: string) => {
  return listState.userList.some(l => l.sourceListId === `board__${boardId}`)
}

export const isSonglistCollected = (source: LX.OnlineSource, id: string) => {
  return listState.userList.some(l => l.source === source && (l.sourceListId === id || l.sourceListId === `${source}__${id}`))
}

export const collectBoard = async(boardId: string, name: string, source: LX.OnlineSource) => {
  const sourceListId = `board__${boardId}`
  const targetList = listState.userList.find(l => l.sourceListId === sourceListId)
  if (targetList) {
    const confirm = await confirmDialog({
      message: global.i18n.t('duplicate_list_tip', { name: targetList.name }),
      cancelButtonText: global.i18n.t('list_import_part_button_cancel'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
    })
    if (!confirm) return
    void syncSourceList(targetList)
    return
  }
  try {
    const list = await getBoardDetailAll(boardId)
    await createList({
      name,
      id: `${source}_${toMD5(sourceListId)}`,
      list,
      source,
      sourceListId,
    })
    toast(global.i18n.t('collect_success'))
  } catch (err) {
    console.log(err)
    toast('收藏失败，请稍后重试')
  }
}

export const collectSonglist = async(source: LX.OnlineSource, id: string, name: string) => {
  const targetList = listState.userList.find(l => l.source === source && (l.sourceListId === id || l.sourceListId === `${source}__${id}`))
  if (targetList) {
    const confirm = await confirmDialog({
      message: global.i18n.t('duplicate_list_tip', { name: targetList.name }),
      cancelButtonText: global.i18n.t('list_import_part_button_cancel'),
      confirmButtonText: global.i18n.t('confirm_button_text'),
    })
    if (!confirm) return
    void syncSourceList(targetList)
    return
  }
  try {
    const list = await getSonglistDetailAll(source, id)
    await createList({
      name,
      id: `${source}_${toMD5(`${source}__${id}`)}`,
      list,
      source,
      sourceListId: id,
    })
    toast(global.i18n.t('collect_success'))
  } catch (err) {
    console.log(err)
    toast('收藏失败，请稍后重试')
  }
}

export const toggleLove = async(song: LX.Music.MusicInfo) => {
  try {
    const list = await getListMusics(LIST_IDS.LOVE)
    const exists = list.some(m => m.id === song.id)
    if (exists) {
      await removeListMusics(LIST_IDS.LOVE, [song.id])
      toast('已取消收藏')
      return false
    }
    await addListMusics(LIST_IDS.LOVE, [song], addLocation())
    toast('已收藏到我的收藏')
    return true
  } catch (err) {
    console.log(err)
    toast('操作失败，请稍后重试')
    return false
  }
}

export const addLater = (songs: LX.Music.MusicInfo[], listId: string | null = null) => {
  if (!songs.length) return
  addTempPlayList(songs.map(musicInfo => ({ musicInfo, listId })))
  toast(`已加入稍后播放（${songs.length} 首）`)
}

export const addSongsToPlaylist = async(listId: string, songs: LX.Music.MusicInfo[]) => {
  if (!songs.length) return
  try {
    await addListMusics(listId, songs, addLocation())
    toast(global.i18n.t('list_edit_action_tip_add_success'))
  } catch (err) {
    console.log(err)
    toast(global.i18n.t('list_edit_action_tip_add_failed'))
  }
}

export const removeSongsFromPlaylist = async(listId: string, ids: string[]) => {
  if (!ids.length) return
  try {
    await removeListMusics(listId, ids)
    toast('已从歌单移除')
  } catch (err) {
    console.log(err)
    toast('移除失败')
  }
}
