export type NextTab = 'playlists' | 'hot' | 'search' | 'me'

export type PlaylistKind = 'default' | 'love' | 'local' | 'user'

export type HotMode = 'songs' | 'playlists' | 'boards'

export type SearchType = 'music' | 'songlist'

export type SubPageKey = 'settings' | 'sources' | 'localManage' | 'sync' | 'backup' | 'update' | 'about' | 'later'

export type DetailTarget =
  | {
    type: 'localList'
    listId: string
    kind: PlaylistKind
  }
  | {
    type: 'onlinePlaylist'
    source: LX.OnlineSource
    id: string
    name: string
    img?: string
    author?: string
    playCount?: string | number
  }
  | {
    type: 'board'
    source: LX.OnlineSource
    id: string
    name: string
    img?: string
  }
