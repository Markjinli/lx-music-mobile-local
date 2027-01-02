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
  unlink,
} from '@/utils/fs'
import { getPlayQuality } from '@/core/music/utils'
import settingState from '@/store/setting/state'

const DOWNLOAD_DIR = `${externalStorageDirectoryPath}/Music/M音乐`
const AUDIO_EXTS = ['mp3', 'flac', 'm4a', 'aac', 'wav', 'ogg', 'ape']

let permissionDenied = false
const activeDownloads = new Set<string>()

const ensurePermission = async(): Promise<boolean> => {
  if (permissionDenied) return false
  try {
    if (await checkStoragePermissions()) return true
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

const ensureDir = async() => {
  if (await existsFile(DOWNLOAD_DIR)) return
  await mkdir(DOWNLOAD_DIR)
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

export const autoDownloadMusic = async(
  musicInfo: LX.Music.MusicInfo | LX.Download.ListItem,
  url: string,
) => {
  if (!settingState.setting['player.isAutoDownload']) return
  if ('progress' in musicInfo) return
  if (musicInfo.source === 'local') return
  if (!/^https?:\/\//i.test(url)) return
  const onlineMusicInfo = musicInfo
  const key = onlineMusicInfo.id
  if (activeDownloads.has(key)) return
  activeDownloads.add(key)

  let tempPath = ''
  try {
    if (!await ensurePermission()) return
    await ensureDir()
    const ext = guessExt(url, onlineMusicInfo)
    const baseName = formatMusicName(
      settingState.setting['download.fileName'],
      onlineMusicInfo.name,
      onlineMusicInfo.singer,
    )
    const name = sanitizeFileName(baseName)
    const fileName = `${name}.${ext}`
    const filePath = `${DOWNLOAD_DIR}/${fileName}`
    if (await existsFile(filePath)) return
    tempPath = `${filePath}.part`
    if (await existsFile(tempPath)) {
      await unlink(tempPath).catch(() => {})
    }
    const { promise } = downloadFile(url, tempPath, {
      connectionTimeout: 15000,
      readTimeout: 30000,
    })
    const result = await promise
    if (result?.statusCode != null && (result.statusCode < 200 || result.statusCode >= 300)) {
      throw new Error(`HTTP ${result.statusCode}`)
    }
    const renamed = await rename(tempPath, fileName)
    if (!renamed) throw new Error('rename failed')
    tempPath = ''
    toast(`已自动下载：${name}`, 'short')
  } catch (err: any) {
    console.log('[autoDownload] failed:', err?.message ?? err)
    if (tempPath) await unlink(tempPath).catch(() => {})
  } finally {
    activeDownloads.delete(key)
  }
}
