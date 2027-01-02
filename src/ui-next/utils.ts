import { COVER_PAIRS } from './theme'

export type AnyMusic = LX.Music.MusicInfo | LX.Download.ListItem

export interface SongView {
  id: string
  name: string
  singer: string
  album: string
  pic: string | null | undefined
  interval: string
  source: string
  raw: AnyMusic
  song: LX.Music.MusicInfo
}

export const normalizeSong = (music: AnyMusic): LX.Music.MusicInfo => {
  return 'progress' in music ? music.metadata.musicInfo : music
}

export const viewSong = (music: AnyMusic): SongView => {
  const song = normalizeSong(music)
  return {
    id: song.id,
    name: song.name,
    singer: song.singer,
    album: song.meta?.albumName ?? '',
    pic: song.meta?.picUrl,
    interval: song.interval ?? '',
    source: song.source,
    raw: music,
    song,
  }
}

export const formatTime = (seconds: number): string => {
  const value = Math.max(0, Math.floor(seconds || 0))
  const m = Math.floor(value / 60)
  const s = value % 60
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`
}

export const parseTime = (text?: string | null): number => {
  if (!text) return 0
  const parts = text.split(':').map(Number)
  if (parts.length === 2) return (parts[0] || 0) * 60 + (parts[1] || 0)
  if (parts.length === 3) return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0)
  return 0
}

export const hashSeed = (seed: string | number): number => {
  const str = String(seed ?? '')
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export const coverPairFor = (seed: string | number): readonly [string, string] => {
  return COVER_PAIRS[hashSeed(seed) % COVER_PAIRS.length]
}

export const firstChar = (text?: string): string => {
  return Array.from(String(text ?? '?'))[0] ?? '?'
}

export const formatCount = (count?: string | number): string => {
  if (count == null || count === '') return ''
  return String(count)
}

export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value))
}
