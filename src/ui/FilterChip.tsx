import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Check } from 'lucide-react'
import { fonts } from './theme'
import { controlStyle } from './Button'
import { useTokens } from './ThemeProvider'

type FilterChipProps = {
  label: string
  selected: boolean
  disabled?: boolean
  variant?: 'chip' | 'checkbox'
  onPress: () => void
}

export function FilterChip({ label, selected, disabled, variant = 'chip', onPress }: FilterChipProps) {
  const t = useTokens()
  const chip = variant === 'chip'
  const surface = {
    backgroundColor: selected ? t.accent : t.surface,
    borderColor: selected ? t.accent : t.edge,
  }
  return (
    <Pressable
      role="checkbox"
      aria-label={label}
      aria-checked={selected}
      onPress={onPress}
      disabled={disabled}
      style={controlStyle(t.accent, [styles.row, chip && styles.chip, chip && surface], disabled)}
    >
      {!chip && (
        <View style={[styles.checkbox, surface]}>
          {selected && <Check size={14} color={t.onAccent} strokeWidth={3} aria-hidden />}
        </View>
      )}
      <Text
        style={[styles.text, chip && styles.chipText, { color: chip && selected ? t.onAccent : t.ink }]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: '100%',
    paddingVertical: 6,
    borderRadius: 6,
  },
  chip: { paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, justifyContent: 'center' },
  checkbox: {
    width: 19,
    height: 19,
    borderWidth: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: fonts.body, fontSize: 15, fontWeight: '500', flexShrink: 1 },
  chipText: { fontSize: 14, fontWeight: '700' },
})
