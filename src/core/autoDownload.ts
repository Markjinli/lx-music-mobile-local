import {
  checkStoragePermissions,
  formatMusicName,
  requestStoragePermission,
  toast,
} from '@/utils/tools'
import {
  downloadFile,
  existsFile,
  externalStorageDirectoryPath,
  mkdir,
  rename,
  stat,
  writeFile,
  unlink,
} from '@/utils/fs'
import { getPlayQuality } from '@/core/music/utils'
import settingState from '@/store/setting/state'
import { getData, saveData } from '@/plugins/storage'

export const DEFAULT_DOWNLOAD_DIR = `${externalStorageDirectoryPath}/Music/M音乐`
const AUDIO_EXTS = ['mp3', 'flac', 'm4a', 'aac', 'wav', 'ogg', 'ape']

let permissionDenied = false
const activeDownloads = new Set<string>()

const ensurePermission = async(): Promise<boolean> => {
  try {
    if (await checkStoragePermissions()) return true
    if (permissionDenied) return false
    const result = await requestStoragePermission()
    if (result === true) return true
    // eslint-disable-next-line require-atomic-updates
    permissionDenied = true
    toast('自动下载需要存储权限，请在系统设置中允许', 'long')
    return false
  } catch (err) {
    console.log('[autoDownload] permission failed', err)
    return false
  }
}

const ensureDir = async(dir: string) => {
  if (!await existsFile(dir)) await mkdir(dir)
}

export const testDownloadDir = async(dir: string) => {
  await ensureDir(dir)
  const probe = `${dir}/.lx-test-${Date.now()}-${Math.random()}`
  await writeFile(probe, 'ok')
  try {
    if ((await stat(probe)).size !== 2) throw new Error('Storage test failed')
  } finally {
    await unlink(probe)
  }
}

const guessExt = (url: string, musicInfo: LX.Music.MusicInfoOnline): string => {
  const path = url.split('?')[0].split('#')[0]
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(path)
  const ext = match?.[1]?.toLowerCase()
  if (ext && AUDIO_EXTS.includes(ext)) return ext
  try {
    const quality = getPlayQuality(settingState.setting['player.playQuality'], musicInfo)
    if (quality === 'flac' || quality === 'flac24bit') return 'flac'
  } catch (err) {
    console.log('[autoDownload] get quality failed', err)
  }
  return 'mp3'
}

const sanitizeFileName = (name: string): string => {
  let value = ''
  for (const char of name) {
    const code = char.codePointAt(0) ?? 0
    if (code < 32) continue
    value += '\\/:*?"<>|'.includes(char) ? '_' : char
  }
  value = value.replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '').slice(0, 120)
  return value || '未命名'
}

const songName = (song: LX.Music.MusicInfoOnline) => sanitizeFileName(
  formatMusicName(settingState.setting['download.fileName'], song.name, song.singer),
)
const directory = () => settingState.setting['download.directory'] || DEFAULT_DOWNLOAD_DIR
const indexKey = (id: string) => `@auto_download_path_v1:${id}`
const isAudio = async(path: string) => {
  try {
    const info = await stat(path)
    return info.isFile && info.size > 0
  } catch {
    return false
  }
}

export const findDownloadedMusic = async(song: LX.Player.PlayMusic) => {
  if ('progress' in song || song.source === 'local') return null
  try {
    if (!await checkStoragePermissions()) return null
    const key = indexKey(song.id)
    const saved = await getData<string>(key).catch(() => null)
    if (saved && await isAudio(saved)) return saved
    // Older versions saved audio without an ID index.
    const name = songName(song)
    for (const dir of new Set([directory(), DEFAULT_DOWNLOAD_DIR])) {
      const paths = AUDIO_EXTS.map(ext => `${dir}/${name}.${ext}`)
      const found = await Promise.all(paths.map(isAudio))
      const path = paths[found.indexOf(true)]
      if (!path) continue
      void saveData(key, path).catch(() => {})
      return path
    }
  } catch (err) {
    console.log('[autoDownload] lookup failed', err)
  }
  return null
}

export const autoDownloadMusic = async(
  musicInfo: LX.Music.MusicInfo | LX.Download.ListItem,
  url: string,
) => {
  if (!settingState.setting['player.isAutoDownload']) return
  if ('progress' in musicInfo) return
  if (musicInfo.source === 'local') return
  if (!/^https?:\/\//i.test(url)) return
  const onlineMusicInfo = musicInfo
  const dir = directory()
  const name = songName(onlineMusicInfo)
  const key = `${dir}/${name}`
  if (activeDownloads.has(key)) return
  activeDownloads.add(key)

  let tempPath = ''
  try {
    if (!await ensurePermission()) return
    await ensureDir(dir)
    const ext = guessExt(url, onlineMusicInfo)
    const fileName = `${name}.${ext}`
    const filePath = `${dir}/${fileName}`
    if (await existsFile(filePath)) return
    tempPath = `${filePath}.${Date.now()}.part`
    const { promise } = downloadFile(url, tempPath, {
      connectionTimeout: 15000,
      readTimeout: 30000,
    })
    const result = await promise
    if (result?.statusCode != null && (result.statusCode < 200 || result.statusCode >= 300)) {
      throw new Error(`HTTP ${result.statusCode}`)
    }
    if (!await isAudio(tempPath) || await existsFile(filePath)) throw new Error('Empty download or destination exists')
    const renamed = await rename(tempPath, fileName)
    if (!renamed) throw new Error('rename failed')
    tempPath = ''
    await saveData(indexKey(onlineMusicInfo.id), filePath)
    toast(`已自动下载：${name}`, 'short')
  } catch (err: any) {
    console.log('[autoDownload] failed:', err?.message ?? err)
    if (tempPath) await unlink(tempPath).catch(() => {})
  } finally {
    activeDownloads.delete(key)
  }
}
