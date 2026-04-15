import React from 'react';
import { View } from 'react-native';
import { Text } from './Typography';
import type { Plan } from '@/features/subscription/types';

interface PlanBadgeProps {
  plan: Plan;
  size?: 'sm' | 'md';
}

const PLAN_STYLES: Record<Plan, { bg: string; text: string; label: string }> = {
  free: {
    bg: 'rgba(80,72,136,0.3)',
    text: '#8C84B8',
    label: 'FREE',
  },
  pro: {
    bg: 'rgba(119,99,237,0.2)',
    text: '#9882F8',
    label: 'PRO',
  },
  premium: {
    bg: 'rgba(0,212,255,0.15)',
    text: '#00D4FF',
    label: 'PREMIUM',
  },
};

export function PlanBadge({ plan, size = 'sm' }: PlanBadgeProps) {
  const styles = PLAN_STYLES[plan];
  const paddingH = size === 'sm' ? 8 : 12;
  const paddingV = size === 'sm' ? 3 : 5;
  const fontSize = size === 'sm' ? 10 : 12;

  return (
    <View
      style={{
        paddingHorizontal: paddingH,
        paddingVertical: paddingV,
        borderRadius: 999,
        backgroundColor: styles.bg,
        borderWidth: 1,
        borderColor: `${styles.text}55`,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        style={{
          fontSize,
          fontWeight: '700',
          letterSpacing: 1.2,
          color: styles.text,
        }}
      >
        {plan === 'premium' ? '✦ ' : ''}{styles.label}
      </Text>
    </View>
  );
}
