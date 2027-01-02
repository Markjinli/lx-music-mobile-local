import { useEffect, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import musicSdk from '@/utils/musicSdk'
import { Icon } from '@/components/common/Icon'
import { useElderTheme } from './theme'

export const mergeSuggestions = (query: string, history: string[], online: string[]) => {
  const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase()
  const key = normalize(query)
  const seen = new Set([key])
  const rows: Array<{ word: string, recent: boolean }> = []
  const add = (word: string, recent: boolean) => {
    if (typeof word !== 'string') return
    const id = normalize(word)
    if (!id || seen.has(id) || (recent && !id.includes(key))) return
    seen.add(id)
    rows.push({ word: word.trim(), recent })
  }
  for (const word of history) {
    add(word, true)
    if (rows.length === 2) break
  }
  for (const word of online) {
    add(word, false)
    if (rows.length === 6) break
  }
  return rows
}

interface Props {
  query: string
  history: string[]
  onSearch: (word: string) => void
}

export const SearchSuggestions = ({ query, history, onSearch }: Props) => {
  const { palette, fs } = useElderTheme()
  const [online, setOnline] = useState<string[]>([])
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      void musicSdk.kw.tipSearch.search(query).then((words: string[]) => {
        if (active && Array.isArray(words)) setOnline(words)
      }).catch(() => {})
    }, 200)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])
  const rows = mergeSuggestions(query, history, online)
  if (!rows.length) rows.push({ word: query, recent: false })
  return (
    <View style={{ marginTop: 8, borderRadius: 18, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border }}>
      {rows.map(({ word, recent }, index) => (
        <TouchableOpacity
          key={word}
          accessibilityRole="button"
          accessibilityLabel={`搜索${word}`}
          onPress={() => { onSearch(word) }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, marginHorizontal: 16, paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderColor: palette.border }}
        >
          <Icon name="search-2" size={20} color={palette.accent} />
          <Text numberOfLines={2} allowFontScaling={false} style={{ flex: 1, fontSize: fs(20), color: palette.text, fontWeight: '600' }}>
            {word === query ? `搜索“${word}”` : word}
          </Text>
          {recent && <Text allowFontScaling={false} style={{ fontSize: fs(16), color: palette.muted }}>最近</Text>}
        </TouchableOpacity>
      ))}
    </View>
  )
}
