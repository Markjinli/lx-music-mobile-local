import { memo, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import { Icon } from '@/components/common/Icon'
import { ElderEmptyNote, ElderSongCard } from './components'
import { useElderTheme } from './theme'
import { SearchSuggestions } from './SearchSuggestions'

export interface ElderSearchPageProps {
  query: string
  ran: boolean
  results: LX.Music.MusicInfoOnline[]
  resultsQuery: string
  timings: string[]
  loading: boolean
  error: string | null
  currentId: string | null
  isPlay: boolean
  songLoading: boolean
  history: string[]
  onChangeQuery: (text: string) => void
  onRunSearch: (word?: string) => void
  onClear: () => void
  onRemoveHistory: (index: number) => void
  onClearHistory: () => void
  onPlaySong: (index: number) => void
  onOpenSettings: () => void
  initialScrollY: number
  onScrollY: (y: number) => void
}

export const ElderSearchPage = memo(({
  query,
  ran,
  results,
  resultsQuery,
  timings,
  loading,
  error,
  currentId,
  isPlay,
  songLoading,
  history,
  onChangeQuery,
  onRunSearch,
  onClear,
  onRemoveHistory,
  onClearHistory,
  onPlaySong,
  onOpenSettings,
  initialScrollY,
  onScrollY,
}: ElderSearchPageProps) => {
  const { palette, fs, dark } = useElderTheme()
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<TextInput>(null)
  const scrollRef = useRef<ScrollView>(null)
  const restoredRef = useRef(false)
  const trimmed = query.trim()
  const showTips = focused && !!trimmed

  useEffect(() => {
    const listener = Keyboard.addListener('keyboardDidHide', () => { inputRef.current?.blur() })
    return () => { listener.remove() }
  }, [])

  const submit = (word = trimmed) => {
    if (!word) return
    setFocused(false)
    inputRef.current?.blur()
    scrollRef.current?.scrollTo({ y: 0, animated: false })
    onRunSearch(word)
  }

  const handleClear = () => {
    onClear()
    inputRef.current?.focus()
  }

  const handleContentSizeChange = () => {
    if (restoredRef.current) return
    restoredRef.current = true
    if (initialScrollY > 0) scrollRef.current?.scrollTo({ y: initialScrollY, animated: false })
  }

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollY(e.nativeEvent.contentOffset.y)
  }

  const resultQuery = resultsQuery || trimmed

  const renderBody = () => {
    if (!trimmed || (!results.length && (!ran || loading || !!error || (resultsQuery !== '' && resultsQuery !== trimmed)))) {
      return (
        <>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginHorizontal: 4,
            marginTop: 24,
            marginBottom: 12,
          }}>
            <RNText
              allowFontScaling={false}
              style={{ fontSize: fs(20), fontWeight: '800', color: palette.text }}
            >搜索历史</RNText>
            {history.length
              ? (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    accessibilityLabel="清空搜索历史"
                    onPress={onClearHistory}
                    style={{ paddingVertical: 8, paddingHorizontal: 10 }}
                  >
                    <RNText
                      allowFontScaling={false}
                      style={{ fontSize: fs(17), fontWeight: '700', color: palette.muted }}
                    >清空</RNText>
                  </TouchableOpacity>
                )
              : null}
          </View>
          {history.length
            ? (
                <View style={{ gap: 12 }}>
                  {history.map((word, index) => (
                    <View
                      key={`${word}_${index}`}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        minHeight: 68,
                        borderRadius: 20,
                        backgroundColor: palette.surface,
                        borderWidth: 2,
                        borderColor: palette.border,
                      }}
                    >
                      <TouchableOpacity
                        activeOpacity={0.82}
                        onPress={() => { submit(word) }}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                          paddingVertical: 14,
                          paddingLeft: 16,
                          paddingRight: 4,
                        }}
                      >
                        <Icon name="music_time" size={24} color={palette.muted} />
                        <RNText
                          allowFontScaling={false}
                          numberOfLines={1}
                          style={{
                            flex: 1,
                            fontSize: fs(20),
                            fontWeight: '700',
                            color: palette.text,
                            lineHeight: fs(20) * 1.3,
                          }}
                        >{word}</RNText>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        accessibilityLabel={`删除搜索历史 ${word}`}
                        onPress={() => { onRemoveHistory(index) }}
                        style={{
                          width: 56,
                          height: 60,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon name="close" size={24} color={palette.muted} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )
            : <ElderEmptyNote text="还没有搜索记录，输入歌名或歌手搜索吧。" />}
        </>
      )
    }

    if (!results.length) {
      return (
        <ElderEmptyNote
          text={`没有找到「${resultQuery}」相关的歌。\n可以换成歌名，或者试试输入歌手名字。`}
        />
      )
    }

    return (
      <>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginHorizontal: 4,
          marginTop: 22,
          marginBottom: 12,
        }}>
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(19), fontWeight: '800', color: palette.text, flexShrink: 1 }}
          >和「{resultQuery}」有关的歌</RNText>
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(16), fontWeight: '600', color: palette.muted, flexShrink: 0 }}
          >找到 {results.length} 首</RNText>
        </View>
        <View style={{ gap: 12 }}>
          {results.map((music, index) => (
            <ElderSongCard
              key={`${music.id}_${index}`}
              music={music}
              current={music.id === currentId}
              playing={isPlay}
              loading={songLoading}
              onPress={() => { onPlaySong(index) }}
            />
          ))}
        </View>
      </>
    )
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
      ref={scrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={handleScroll}
      onContentSizeChange={handleContentSizeChange}
    >
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingTop: 6,
        paddingBottom: 16,
      }}>
        <RNText
          allowFontScaling={false}
          style={{ fontSize: fs(34), lineHeight: fs(34) * 1.2, fontWeight: '800', color: palette.text }}
        >搜索</RNText>
        <TouchableOpacity
          activeOpacity={0.75}
          accessibilityLabel="设置"
          onPress={onOpenSettings}
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            backgroundColor: palette.surface,
            borderWidth: 2,
            borderColor: palette.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="setting" size={25} color={palette.text2} />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          height: 68,
          paddingLeft: 16,
          paddingRight: 8,
          borderRadius: 20,
          backgroundColor: palette.surface,
          borderWidth: 2,
          borderColor: focused ? palette.accent : palette.border,
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 6 },
          elevation: 4,
        }}>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={onChangeQuery}
            onSubmitEditing={() => { submit() }}
            onFocus={() => { setFocused(true) }}
            onBlur={() => { setFocused(false) }}
            placeholder="输入歌名或歌手"
            placeholderTextColor={palette.muted}
            returnKeyType="search"
            autoCorrect={false}
            allowFontScaling={false}
            selectionColor={palette.accent}
            style={{
              flex: 1,
              minWidth: 0,
              height: 64,
              paddingVertical: 0,
              fontSize: fs(22),
              color: palette.text,
            }}
          />
          {query
            ? (
                <TouchableOpacity
                  activeOpacity={0.7}
                  accessibilityLabel="清空搜索"
                  onPress={handleClear}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name="close" size={24} color={palette.muted} />
                </TouchableOpacity>
              )
            : null}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          accessibilityLabel="搜索"
          onPress={() => { submit() }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            height: 68,
            paddingHorizontal: 16,
            borderRadius: 20,
            backgroundColor: palette.buttonBg,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 7 },
            elevation: 5,
          }}
        >
          <Icon name="search-2" size={26} color={palette.buttonText} />
          <RNText
            allowFontScaling={false}
            style={{ fontSize: fs(22), fontWeight: '800', color: palette.buttonText }}
          >搜索</RNText>
        </TouchableOpacity>
      </View>

        {!showTips && timings.length > 0 && (
          <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: palette.surface }}>
            {timings.map((line, index) => (
              <RNText key={index} allowFontScaling={false} style={{ color: palette.text2, fontSize: fs(15), lineHeight: fs(21) }}>{line}</RNText>
            ))}
          </View>
        )}
        {showTips
          ? <SearchSuggestions key={trimmed} query={trimmed} history={history} onSearch={submit} />
          : renderBody()}
      </ScrollView>
      {!showTips && (loading || error)
        ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFillObject, { alignItems: 'center', justifyContent: 'center' }]}
            >
              <View style={{
                minWidth: 136,
                paddingHorizontal: 22,
                paddingVertical: 18,
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                backgroundColor: dark ? 'rgba(24, 30, 39, 0.86)' : 'rgba(255, 255, 255, 0.9)',
                borderWidth: 2,
                borderColor: palette.borderStrong,
                shadowColor: '#000',
                shadowOpacity: 0.25,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
                elevation: 10,
              }}>
                {loading
                  ? <ActivityIndicator size="large" color={palette.accent} />
                  : (
                      <>
                        <Icon name="close" size={44} color={palette.danger} />
                        <RNText
                          allowFontScaling={false}
                          style={{ fontSize: fs(20), fontWeight: '800', color: palette.text }}
                        >搜索失败</RNText>
                      </>
                    )}
              </View>
            </View>
          )
        : null}
    </View>
  )
})

ElderSearchPage.displayName = 'ElderSearchPage'
