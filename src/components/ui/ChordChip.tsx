import React from 'react'
import { Pressable, View } from 'react-native'
import { Text } from './Typography'

// Expanded harmonic roles (scalable + future-proof)
type ChordRole =
  // Funções principais
  | 'tonic' // I
  | 'dominant' // V
  | 'subdominant' // IV

  // Funções diatônicas
  | 'supertonic' // ii
  | 'mediant' // iii
  | 'submediant' // vi
  | 'leading' // vii°

  // Extensões
  | 'secondaryDominant'
  | 'borrowed'
  | 'passing'

  // fallback
  | 'default'

interface ChordChipProps {
  chord: string
  role?: ChordRole
  onPress?: () => void
  active?: boolean
  size?: 'sm' | 'md' | 'lg'
}

// Chord role colors for harmonic context
const roleColors: Record<
  ChordRole,
  { bg: string; text: string; border: string }
> = {
  tonic: {
    bg: 'rgba(119,99,237,0.18)',
    text: '#9882F8',
    border: 'rgba(119,99,237,0.4)'
  },
  dominant: {
    bg: 'rgba(0,212,255,0.12)',
    text: '#00D4FF',
    border: 'rgba(0,212,255,0.35)'
  },
  subdominant: {
    bg: 'rgba(0,200,150,0.12)',
    text: '#00C896',
    border: 'rgba(0,200,150,0.35)'
  },
  mediant: {
    bg: 'rgba(245,166,35,0.12)',
    text: '#F5A623',
    border: 'rgba(245,166,35,0.35)'
  },
  submediant: {
    bg: 'rgba(255,99,132,0.12)',
    text: '#FF6384',
    border: 'rgba(255,99,132,0.35)'
  },
  supertonic: {
    bg: 'rgba(54,162,235,0.12)',
    text: '#36A2EB',
    border: 'rgba(54,162,235,0.35)'
  },
  leading: {
    bg: 'rgba(153,102,255,0.12)',
    text: '#9966FF',
    border: 'rgba(153,102,255,0.35)'
  },

  // Novos roles (cores neutras, prontas pra evolução)
  secondaryDominant: {
    bg: 'rgba(255,206,86,0.12)',
    text: '#FFCE56',
    border: 'rgba(255,206,86,0.35)'
  },
  borrowed: {
    bg: 'rgba(75,192,192,0.12)',
    text: '#4BC0C0',
    border: 'rgba(75,192,192,0.35)'
  },
  passing: {
    bg: 'rgba(201,203,207,0.12)',
    text: '#C9CBCF',
    border: 'rgba(201,203,207,0.35)'
  },

  default: {
    bg: 'rgba(80,72,136,0.3)',
    text: '#C8C4E0',
    border: 'rgba(80,72,136,0.5)'
  }
}

  const sizeStyles = {
  sm: { px: 10, py: 5, fontSize: 12, borderRadius: 8 },
  md: { px: 14, py: 8, fontSize: 15, borderRadius: 10 },
  lg: { px: 18, py: 12, fontSize: 18, borderRadius: 12 }
}

export function ChordChip ({
  chord,
  role = 'default',
  onPress,
  active = false,
  size = 'md'
}: ChordChipProps) {
  const colors = active
    ? roleColors[role === 'default' ? 'tonic' : role]
    : roleColors[role]

  const dim = sizeStyles[size]

  const inner = (
    <View
      style={{
        paddingHorizontal: dim.px,
        paddingVertical: dim.py,
        borderRadius: dim.borderRadius,
        backgroundColor: active ? colors.bg : roleColors.default.bg,
        borderWidth: 1,
        borderColor: active ? colors.border : roleColors.default.border,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: active ? colors.text : 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: active ? 0.5 : 0,
        shadowRadius: 8,
        elevation: active ? 4 : 0
      }}
    >
      <Text
        style={{
          fontSize: dim.fontSize,
          fontWeight: '700',
          color: active ? colors.text : roleColors.default.text,
          letterSpacing: 0.5
        }}
      >
        {chord}
      </Text>
    </View>
  )

  if (onPress) {
    return (
      <Pressable onPress={onPress} className='active:opacity-70'>
        {inner}
      </Pressable>
    )
  }

  return inner
}
