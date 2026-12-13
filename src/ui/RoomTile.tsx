import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Flame, Heart, Star } from 'lucide-react'
import type { Room } from '../contracts/model'
import { roomLabels } from '../domain/statistics'
import { controlStyle } from './Button'
import { fonts } from './theme'
import { useTokens } from './ThemeProvider'

export { roomLabels }
export const roomIcons = { crush: Heart, favorite: Star, dirty: Flame }

type RoomTileProps = {
  room: Room
  count: number
  compact?: boolean
  selected?: boolean
  onPress: () => void
}

export function RoomTile({ room, count, compact, selected = false, onPress }: RoomTileProps) {
  const t = useTokens()
  const Icon = roomIcons[room]
  const color = selected ? t.onAccent : t.accent
  const label = roomLabels[room]
  return (
    <Pressable
      role="button"
      aria-label={label + ', ' + count}
      aria-pressed={selected}
      onPress={onPress}
      style={controlStyle(t.accent, [
        styles.tile,
        compact && styles.compact,
        {
          backgroundColor: selected ? t.accent : t.surface,
          borderColor: selected ? t.accent : t.outline,
        },
      ])}
    >
      <Icon aria-hidden size={20} color={color} strokeWidth={2} fill={selected ? color : 'none'} />
      <Text style={[styles.label, compact && styles.small, { color: selected ? t.onAccent : t.ink }]}>
        {label}
      </Text>
      <Text style={[styles.number, { color }]}>{count}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1,
    borderRadius: 7,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  compact: { flexDirection: 'column', flex: 1, paddingHorizontal: 2, paddingVertical: 11, gap: 5 },
  label: { fontFamily: fonts.body, fontWeight: '800', fontSize: 15, flexGrow: 1, flexShrink: 1 },
  small: { fontSize: 12, textAlign: 'center', letterSpacing: -0.2 },
  number: { fontFamily: fonts.display, fontWeight: '800', fontSize: 18, letterSpacing: -0.6 },
})
