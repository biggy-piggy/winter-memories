import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Heart, SkipForward, Undo2, X } from 'lucide-react'
import type { Mode } from '../contracts/model'
import { Button, controlStyle } from './Button'
import { roomIcons, roomLabels } from './RoomTile'
import { useTokens } from './ThemeProvider'

const commands = ['undo', 'left', 'skip', 'right'] as const
export type Command = (typeof commands)[number]

type ActionBarProps = {
  mode: Mode
  canUndo: boolean
  onAction: (command: Command) => void
  busy?: boolean
}

const pickLabels = { undo: 'Отменить', left: 'Не в моём вкусе', skip: 'Пропустить', right: 'В гарем' }
const pickIcons = { undo: Undo2, left: X, skip: SkipForward, right: Heart }
const sortLabels = {
  undo: 'Отменить',
  left: roomLabels.dirty,
  skip: roomLabels.crush,
  right: roomLabels.favorite,
}
const sortIcons = {
  undo: Undo2,
  left: roomIcons.dirty,
  skip: roomIcons.crush,
  right: roomIcons.favorite,
}

export function ActionBar({ mode, canUndo, onAction, busy }: ActionBarProps) {
  const t = useTokens()
  const sorting = mode === 'sort'
  return (
    <View
      role="group"
      aria-label={sorting ? 'Распределить' : 'Подбор'}
      aria-busy={busy}
      style={[styles.row, sorting && styles.sort]}
    >
      {commands.map((command) => {
        const disabled = busy || (command === 'undo' && !canUndo)
        const primary = command === 'right'
        const onPress = () => onAction(command)
        if (sorting) {
          return (
            <Button
              key={command}
              icon={sortIcons[command]}
              label={sortLabels[command]}
              variant={primary ? 'primary' : 'outline'}
              disabled={disabled}
              onPress={onPress}
              style={styles.destination}
            />
          )
        }
        const Icon = pickIcons[command]
        const color = primary ? t.onAccent : t.ink
        return (
          <Pressable
            key={command}
            role="button"
            aria-label={pickLabels[command]}
            disabled={disabled}
            onPress={onPress}
            style={controlStyle(
              t.accent,
              [
                styles.square,
                { borderColor: t.edge, backgroundColor: t.surface },
                primary && styles.heart,
                primary && { backgroundColor: t.accent },
              ],
              disabled,
            )}
          >
            <Icon
              aria-hidden
              size={primary ? 28 : 25}
              color={color}
              fill={primary ? color : 'none'}
              strokeWidth={primary ? 1.5 : 2}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingHorizontal: 6 },
  square: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1,
  },
  heart: { width: 76, borderWidth: 0, borderRadius: 27 },
  sort: { flexWrap: 'wrap', paddingHorizontal: 0, gap: 8 },
  destination: { flexBasis: '46%', flexGrow: 1, paddingHorizontal: 3, gap: 4 },
})
