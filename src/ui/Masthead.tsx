import React from 'react'
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { fonts } from './theme'
import { useTokens } from './ThemeProvider'

export function Wordmark() {
  const t = useTokens()
  return (
    <View style={styles.logo}>
      <View style={styles.slashes}>
        {[0, 1, 2].map((n) => (
          <View key={n} style={[styles.slash, { backgroundColor: t.accent }]} />
        ))}
      </View>
      <Text style={[styles.display, styles.brand, { color: t.ink }]}>Winter Memories</Text>
    </View>
  )
}

export function SectionTitle({ children }: { children: string }) {
  const t = useTokens()
  const { width } = useWindowDimensions()
  const small = width < 365 || width >= 1100
  const fontSize = children.length > 10 ? (small ? 17 : 20) : small ? 23 : 25
  return (
    <View style={styles.heading}>
      <Text
        role="heading"
        style={[styles.display, { color: t.ink, fontSize, lineHeight: fontSize + 11 }]}
      >
        {children}
      </Text>
      <View style={[styles.underline, { backgroundColor: t.accent }]} />
    </View>
  )
}

export function Halftone() {
  const t = useTokens()
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        pointerEvents: 'none',
        width: '47%',
        maxWidth: 210,
        height: 76,
        backgroundImage: 'radial-gradient(' + t.pattern + ' 19%, transparent 22%)',
        backgroundSize: '5px 5px',
        maskImage: 'linear-gradient(235deg, black 2%, transparent 70%)',
      }}
    />
  )
}

const styles = StyleSheet.create({
  display: {
    fontFamily: fonts.display,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: -1,
    transform: [{ skewX: '-11deg' }, { scaleY: 1.28 }],
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 3 },
  slashes: { flexDirection: 'row', gap: 3, transform: [{ skewX: '-19deg' }] },
  slash: { width: 5, height: 14 },
  brand: { fontSize: 16, lineHeight: 24, letterSpacing: -0.8, fontWeight: '900' },
  heading: { flexShrink: 1, gap: 5, paddingHorizontal: 2 },
  underline: { height: 4, transform: [{ skewX: '-23deg' }, { rotate: '-2deg' }] },
})
