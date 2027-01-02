import { memo } from 'react'
import { ScrollView, Text as RNText, View } from 'react-native'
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
}

export const ElderHistoryPage = memo(({
  sections,
  loaded,
  currentId,
  isPlay,
  songLoading,
  onPlaySong,
}: ElderHistoryPageProps) => {
  const { palette, fs } = useElderTheme()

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
            alignItems: 'baseline',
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
          </View>
          <View style={{ gap: 12 }}>
            {section.data.map(item => (
              <ElderSongCard
                key={item.song.id}
                music={item.song}
                current={item.song.id === currentId}
                playing={isPlay}
                loading={songLoading}
                onPress={() => { onPlaySong(item.song) }}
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
