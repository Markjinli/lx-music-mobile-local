import { memo, useState } from 'react'
import { Alert, ScrollView, Text as RNText, TouchableOpacity, View } from 'react-native'
import { ElderEmptyNote, ElderSongCard } from './components'
import { useElderTheme } from './theme'
import type { ElderHistorySection } from './history'

export interface ElderHistoryPageProps {
  sections: ElderHistorySection[]
  loaded: boolean
  currentId: string | null
  isPlay: boolean
  songLoading: boolean
  onPlaySong: (song: LX.Music.MusicInfo) => void
  onRemove: (id: string) => void
}

export const ElderHistoryPage = memo(({
  sections,
  loaded,
  currentId,
  isPlay,
  songLoading,
  onPlaySong,
  onRemove,
}: ElderHistoryPageProps) => {
  const { palette, fs } = useElderTheme()
  const [editing, setEditing] = useState(false)
  const confirmRemove = (song: LX.Music.MusicInfo) => {
    Alert.alert('从歌单删除？', `《${song.name}》 ${song.singer || ''}\n仅移除听歌记录，保留本地文件和当前播放队列。`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          onRemove(song.id)
          if (sections.length === 1 && sections[0].data.length === 1) setEditing(false)
        },
      },
    ])
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 }}
      showsVerticalScrollIndicator={false}
    >
      {sections.map((section, sectionIndex) => (
        <View key={section.title} style={{ marginBottom: 10 }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginHorizontal: 4,
            marginTop: sectionIndex === 0 ? 6 : 22,
            marginBottom: 10,
          }}>
            <RNText
              allowFontScaling={false}
              style={{ fontSize: fs(21), fontWeight: '800', color: palette.text }}
            >{section.title}</RNText>
            <RNText
              allowFontScaling={false}
              style={{ fontSize: fs(15), fontWeight: '600', color: palette.muted }}
            >{section.data.length} 首</RNText>
            {sectionIndex === 0 && (
              <TouchableOpacity
                onPress={() => { setEditing(!editing) }}
                style={{ marginLeft: 'auto', paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', backgroundColor: palette.accentSoft, borderRadius: 14 }}
              >
                <RNText allowFontScaling={false} style={{ color: palette.accent, fontSize: fs(18), fontWeight: '700' }}>
                  {editing ? '完成' : '管理'}
                </RNText>
              </TouchableOpacity>
            )}
          </View>
          <View style={{ gap: 12 }}>
            {section.data.map(item => (
              <ElderSongCard
                key={item.song.id}
                music={item.song}
                current={item.song.id === currentId}
                playing={isPlay}
                loading={songLoading}
                editing={editing}
                onPress={() => {
                  if (editing) confirmRemove(item.song)
                  else onPlaySong(item.song)
                }}
              />
            ))}
          </View>
        </View>
      ))}
      {loaded && !sections.length
        ? <ElderEmptyNote text="还没有听过的歌，去搜索一首吧。" />
        : null}
    </ScrollView>
  )
})

ElderHistoryPage.displayName = 'ElderHistoryPage'
