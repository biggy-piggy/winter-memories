import React from 'react'
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { ArrowUpRight } from 'lucide-react'
import { controlStyle } from './Button'
import { Portrait } from './Portrait'
import { fonts } from './theme'
import { useTokens } from './ThemeProvider'
import { layoutFor } from './layout'

type CharacterCardProps = {
  name: string
  title: string
  portrait?: string | null
  onTitlePress?: () => void
  height?: number
}

const reservedHeight = { phone: 375, tablet: 385, desktop: 350 }

export function CharacterCard({ name, title, portrait, onTitlePress, height }: CharacterCardProps) {
  const t = useTokens()
  const viewport = useWindowDimensions()
  const layout = layoutFor(viewport.width)
  const portraitHeight = height ?? Math.max(160, Math.min(viewport.height - reservedHeight[layout], 580))
  const long = name.length > 18
  const small = viewport.width < 365
  const nameSize = long ? (small ? 19 : 23) : small ? 23 : 29
  const titleLabel = <Text style={[styles.title, { color: t.plateText }]}>{title}</Text>
  return (
    <View style={styles.frame}>
      <View style={[styles.offset, { backgroundColor: t.accent }]} />
      <View style={[styles.card, { backgroundColor: t.plate, borderColor: t.plate }]}>
        <View style={{ height: portraitHeight }}>
          <Portrait name={name} uri={portrait} />
        </View>
        <View style={[styles.caption, long && styles.wide]}>
          {!long && (
            <View style={styles.stripes}>
              {[6, 12, 17].map((width) => (
                <View key={width} style={{ width, backgroundColor: t.print }} />
              ))}
            </View>
          )}
          {onTitlePress ? (
            <Pressable
              role="button"
              aria-label={title}
              onPress={onTitlePress}
              style={controlStyle(t.plateText, styles.titleLink, false, -9)}
            >
              {titleLabel}
              <ArrowUpRight size={15} strokeWidth={2.2} color={t.plateText} aria-hidden />
            </Pressable>
          ) : (
            titleLabel
          )}
          <div
            style={{
              color: t.plateText,
              fontFamily: fonts.display,
              fontWeight: 700,
              textTransform: 'uppercase',
              fontSize: nameSize,
              letterSpacing: '-0.025em',
              wordSpacing: '.1em',
              lineHeight: 1.18,
              transformOrigin: 'left center',
              transform: 'skewX(-11deg) scale(.67,1.08)',
              width: '149%',
              overflowWrap: 'anywhere',
              textWrap: 'balance',
            }}
          >
            {name}
          </div>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { paddingRight: 6, paddingBottom: 6 },
  offset: { position: 'absolute', top: 6, left: 6, right: 0, bottom: 0 },
  card: { borderWidth: 1, overflow: 'hidden' },
  caption: { paddingTop: 12, paddingBottom: 13, paddingLeft: 15, paddingRight: 55, gap: 3 },
  wide: { paddingRight: 15 },
  title: { fontFamily: fonts.body, fontWeight: '800', fontSize: 15, lineHeight: 20, flexShrink: 1 },
  titleLink: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    margin: -12,
    zIndex: 1,
  },
  stripes: {
    pointerEvents: 'none',
    position: 'absolute',
    right: -5,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 4,
    transform: [{ skewX: '-18deg' }],
  },
})
