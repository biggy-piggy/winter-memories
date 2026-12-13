import React from 'react'
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native'
import { Hourglass, type LucideIcon } from 'lucide-react'
import { fonts } from './theme'
import { useTokens } from './ThemeProvider'

// RN Web adds keyboard focus and hover to the native Pressable state.
type Interaction = { pressed: boolean; focused?: boolean; hovered?: boolean }

export function controlStyle(
  focusColor: string,
  style: StyleProp<ViewStyle>,
  disabled = false,
  outlineOffset = 3,
) {
  return ({ pressed, focused, hovered }: Interaction): StyleProp<ViewStyle> => [
    styles.target,
    focused && { outlineWidth: 2, outlineStyle: 'solid', outlineOffset, outlineColor: focusColor },
    style,
    disabled ? styles.disabled : pressed ? styles.pressed : hovered && styles.hover,
  ]
}

type ButtonProps = {
  label: string
  icon?: LucideIcon
  iconOnly?: boolean
  variant?: 'primary' | 'outline' | 'ghost'
  disabled?: boolean
  busy?: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
}

export function Button({
  label,
  icon,
  variant = 'primary',
  iconOnly,
  onPress,
  disabled,
  busy,
  style,
}: ButtonProps) {
  const t = useTokens()
  const color = variant === 'primary' ? t.onAccent : variant === 'ghost' ? t.accent : t.ink
  const backgroundColor =
    variant === 'primary' ? t.accent : variant === 'outline' ? t.surface : 'transparent'
  const Icon = busy ? Hourglass : icon
  const locked = busy || disabled
  const compact = iconOnly && icon
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-busy={busy}
      disabled={locked}
      onPress={onPress}
      style={controlStyle(
        t.accent,
        [
          styles.button,
          { backgroundColor },
          variant === 'outline' && { borderWidth: 1, borderColor: t.edge },
          compact && styles.iconOnly,
          style,
        ],
        locked,
      )}
    >
      {Icon && <Icon aria-hidden size={compact ? 23 : 18} color={color} strokeWidth={2} />}
      {!compact && <Text style={[styles.label, { color }]}>{label}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  target: { minHeight: 44, minWidth: 44 },
  disabled: { opacity: 0.47 },
  pressed: { opacity: 0.7 },
  hover: { opacity: 0.85 },
  button: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 7,
  },
  iconOnly: { paddingHorizontal: 0, paddingVertical: 0, width: 44, height: 44 },
  label: {
    fontFamily: fonts.body,
    fontWeight: '800',
    fontSize: 15,
    lineHeight: 20,
    flexShrink: 1,
    textAlign: 'center',
  },
})
