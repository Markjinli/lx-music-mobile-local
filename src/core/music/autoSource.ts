import BackgroundTimer from 'react-native-background-timer'
import musicSdk, { searchMusic } from '@/utils/musicSdk'
import { getUserApiList } from '@/utils/data'
import { assertApiSupport, toast } from '@/utils/tools'
import { toNewMusicInfo, toOldMusicInfo } from '@/utils'
import { requestMsg } from '@/utils/message'
import settingState from '@/store/setting/state'
import { setApiSource } from '@/core/apiSource'
import { getOtherSource, getPlayQuality, handleGetOnlineMusicUrl } from './utils'
import {
  clearAutoSourceDebug,
  finishAutoSourceDebug,
  startAutoSourceDebugAttempt,
  startAutoSourceDebugSearch,
} from './autoSourceDebug'

const SOURCE_TIMEOUT = 5000
const PLATFORM_NAMES: Record<string, string> = {
  kw: '酷我音乐',
  kg: '酷狗音乐',
  tx: 'QQ音乐',
  wy: '网易云音乐',
  mg: '咪咕音乐',
}

export interface AutoSourceMusicUrlResult {
  url: string
  musicInfo: LX.Music.MusicInfoOnline
  quality: LX.Quality
  isFromCache: boolean
}

let currentJobId = 0
let sourceQueue: Promise<void> = Promise.resolve()

const runExclusive = async<T>(task: () => Promise<T>): Promise<T> => {
  const run = sourceQueue.then(task, task)
  sourceQueue = run.then(() => undefined, () => undefined)
  return await run
}

const withTimeout = async<T>(promise: Promise<T>, ms: number): Promise<T> => {
  return await new Promise<T>((resolve, reject) => {
    let settled = false
    const timer = BackgroundTimer.setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error('timeout'))
    }, Math.max(1, ms))
    promise.then(value => {
      if (settled) return
      settled = true
      BackgroundTimer.clearTimeout(timer)
      resolve(value)
    }).catch(err => {
      if (settled) return
      settled = true
      BackgroundTimer.clearTimeout(timer)
      reject(err)
    })
  })
}

const getCandidateApis = async(): Promise<Array<{ id: string, name: string }>> => {
  let apis: Array<{ id: string, name: string }> = []
  try {
    const list = await getUserApiList()
    apis = list
      .filter(api => api.id)
      .map(api => ({ id: api.id, name: api.name || api.id }))
  } catch (err) {
    console.log('[autoSource] get user api list failed', err)
  }
  const seen = new Set<string>()
  apis = apis.filter(api => {
    if (seen.has(api.id)) return false
    seen.add(api.id)
    return true
  })
  const current = settingState.setting['common.apiSource']
  if (!current) return apis
  const currentIndex = apis.findIndex(api => api.id === current)
  if (currentIndex > -1) {
    const [selected] = apis.splice(currentIndex, 1)
    return [selected, ...apis]
  }
  return [{ id: current, name: current }, ...apis]
}

const ensureApiSource = async(apiId: string, deadline: number) => {
  const remaining = () => deadline - Date.now()
  if (remaining() <= 0) throw new Error('timeout')
  if (settingState.setting['common.apiSource'] !== apiId) {
    // 如果上一个源还在初始化，先放弃它，避免切换后被旧初始化回调卡住
    if (!global.lx.apiInitPromise[1]) global.lx.apiInitPromise[1] = true
    setApiSource(apiId)
  }
  const ok = await withTimeout(global.lx.apiInitPromise[0], remaining())
  if (!ok) throw new Error('source init failed')
}

const attemptSource = async(
  musicInfo: LX.Music.MusicInfoOnline,
  quality: LX.Quality | undefined,
  apiId: string,
  jobId: number,
): Promise<AutoSourceMusicUrlResult> => {
  const deadline = Date.now() + SOURCE_TIMEOUT
  return runExclusive(async() => {
    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    await ensureApiSource(apiId, deadline)
    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    if (!assertApiSupport(musicInfo.source)) throw new Error('source not support')
    const targetQuality = quality ?? getPlayQuality(settingState.setting['player.playQuality'], musicInfo)
    if (deadline - Date.now() <= 0) throw new Error('timeout')
    const request = musicSdk[musicInfo.source].getMusicUrl(toOldMusicInfo(musicInfo), targetQuality) as {
      promise: Promise<{ url?: string, type?: LX.Quality }>
    }
    const result = await withTimeout(request.promise, deadline - Date.now())
    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    if (!result?.url) throw new Error('empty url')
    return {
      url: result.url,
      musicInfo,
      quality: result.type ?? targetQuality,
      isFromCache: false,
    }
  })
}

const toError = (err: unknown, fallback: string): Error => {
  if (err instanceof Error) return err
  if (err != null) return new Error(String(err))
  return new Error(fallback)
}

const tryAllApiSources = async(
  musicInfo: LX.Music.MusicInfoOnline,
  quality: LX.Quality | undefined,
  jobId: number,
  onSwitchSource?: () => void,
): Promise<AutoSourceMusicUrlResult> => {
  const apis = await getCandidateApis()
  if (!apis.length) throw new Error('no api source')
  let lastError: unknown
  for (let i = 0; i < apis.length; i++) {
    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    if (i > 0) {
      try {
        onSwitchSource?.()
      } catch {}
    }
    const { id: apiId, name: apiName } = apis[i]
    startAutoSourceDebugAttempt({
      jobId,
      apiName,
      platformName: PLATFORM_NAMES[musicInfo.source] ?? musicInfo.source,
      songName: musicInfo.name,
      singer: musicInfo.singer,
      startedAt: Date.now(),
      timeoutMs: SOURCE_TIMEOUT,
      attempt: i + 1,
      total: apis.length,
    })
    try {
      const result = await attemptSource(musicInfo, quality, apiId, jobId)
      console.log(`[autoSource] ${musicInfo.source} ${musicInfo.name} 使用音源 ${apiId} 获取成功`)
      return result
    } catch (err: any) {
      if (err?.message === requestMsg.cancelRequest) throw err
      lastError = err
      console.log(`[autoSource] ${musicInfo.source} ${musicInfo.name} 音源 ${apiId} 获取失败:`, err?.message ?? err)
    }
  }
  throw toError(lastError, 'all api sources failed')
}

const normalizeText = (text?: string | null): string => {
  return String(text ?? '').toLowerCase().replace(/[\s'".,，&、()（）`~\-<>|/\][!！]/g, '')
}

const isSameNameAndSinger = (item: { name?: string, singer?: string }, musicInfo: LX.Music.MusicInfoOnline): boolean => {
  const name = normalizeText(item.name)
  const originName = normalizeText(musicInfo.name)
  if (!name || name !== originName) return false
  const singer = normalizeText(item.singer)
  const originSinger = normalizeText(musicInfo.singer)
  if (!originSinger) return true
  return singer === originSinger || singer.includes(originSinger) || originSinger.includes(singer)
}

const findFallbackSongs = async(musicInfo: LX.Music.MusicInfoOnline): Promise<LX.Music.MusicInfoOnline[]> => {
  const found: LX.Music.MusicInfoOnline[] = []
  const add = (song: LX.Music.MusicInfoOnline) => {
    if (found.some(item => item.id === song.id)) return
    found.push(song)
  }
  try {
    const otherSource = await getOtherSource(musicInfo)
    for (const song of otherSource) add(song)
  } catch (err) {
    console.log('[autoSource] find exact other source failed', err)
  }
  if (found.length) return found

  // 换平台兜底：放宽时长等匹配限制，只要求歌名 + 歌手一致
  try {
    const lists = await searchMusic({
      name: musicInfo.name,
      singer: musicInfo.singer,
      source: musicInfo.source,
      limit: 25,
    }) as Array<{ list?: Array<{ name?: string, singer?: string } & Record<string, any>> }>
    for (const result of lists) {
      const item = result?.list?.find(song => isSameNameAndSinger(song, musicInfo))
      if (item) add(toNewMusicInfo(item) as LX.Music.MusicInfoOnline)
    }
  } catch (err) {
    console.log('[autoSource] loose other source search failed', err)
  }
  return found
}

export const getOnlineMusicUrlWithAutoSource = async({
  musicInfo,
  quality,
  onToggleSource,
  isRefresh,
  allowToggleSource,
}: {
  musicInfo: LX.Music.MusicInfoOnline
  quality?: LX.Quality
  isRefresh: boolean
  allowToggleSource: boolean
  onToggleSource: (musicInfo?: LX.Music.MusicInfoOnline) => void
}): Promise<AutoSourceMusicUrlResult> => {
  const jobId = ++currentJobId
  clearAutoSourceDebug()
  if (!settingState.setting['player.isAutoSwitchSource']) {
    return handleGetOnlineMusicUrl({ musicInfo, quality, onToggleSource, isRefresh, allowToggleSource })
  }
  let lastError: unknown
  try {
    try {
      return await tryAllApiSources(musicInfo, quality, jobId, () => { onToggleSource() })
    } catch (err: any) {
      if (err?.message === requestMsg.cancelRequest) throw err
      lastError = err
      console.log('[autoSource] all api sources failed for current platform:', err?.message ?? err)
    }

    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    if (!allowToggleSource) throw toError(lastError, 'source failed')

    startAutoSourceDebugSearch({ jobId, songName: musicInfo.name, singer: musicInfo.singer })
    const candidates = await findFallbackSongs(musicInfo)
    for (const candidate of candidates) {
      if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
      try {
        onToggleSource(candidate)
      } catch {}
      try {
        const result = await tryAllApiSources(candidate, undefined, jobId, () => { onToggleSource() })
        console.log(`[autoSource] 已切换到其他平台 ${candidate.source}: ${candidate.name} - ${candidate.singer}`)
        return result
      } catch (err: any) {
        if (err?.message === requestMsg.cancelRequest) throw err
        console.log(`[autoSource] other platform ${candidate.source} failed:`, err?.message ?? err)
      }
    }

    if (jobId !== currentJobId) throw new Error(requestMsg.cancelRequest)
    toast('加载失败', 'long')
    throw new Error('加载失败')
  } finally {
    finishAutoSourceDebug(jobId)
  }
}
