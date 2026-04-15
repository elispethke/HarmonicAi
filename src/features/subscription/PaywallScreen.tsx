import React, { useCallback } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PLANS, PLAN_FEATURES, Plan } from './types';
import { useSubscriptionStore, useLocaleStore, CURRENCIES, AppCurrency } from '@/store';
import { Text, Caption, Body, Overline } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { darkColors } from '@/theme/colors';

// ─── Currency selector ────────────────────────────────────────────────────────

const CURRENCY_LIST: AppCurrency[] = ['BRL', 'EUR', 'USD', 'GBP', 'ARS', 'MXN'];

function CurrencySelector({
  currency,
  onSelect,
}: {
  currency: AppCurrency;
  onSelect: (c: AppCurrency) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
    >
      {CURRENCY_LIST.map((c) => {
        const cfg = CURRENCIES[c];
        const active = c === currency;
        return (
          <Pressable key={c} onPress={() => onSelect(c)} className="active:opacity-70">
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 20,
                borderWidth: 1.5,
                borderColor: active ? darkColors.primary : `${darkColors.border}`,
                backgroundColor: active ? `${darkColors.primary}22` : 'rgba(33,24,96,0.4)',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? darkColors.primaryLight : darkColors.textMuted,
                }}
              >
                {cfg.symbol} {c}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ─── Feature row ─────────────────────────────────────────────────────────────

interface FeatureRowProps {
  label: string;
  value: boolean | string;
  color: string;
}

function FeatureRow({ label, value, color }: FeatureRowProps) {
  const isEnabled = value !== false;

  return (
    <View className="flex-row items-center gap-3 py-1.5">
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: isEnabled ? `${color}22` : 'rgba(80,72,136,0.15)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons
          name={isEnabled ? 'checkmark' : 'close'}
          size={11}
          color={isEnabled ? color : darkColors.textDisabled}
        />
      </View>
      <Text
        style={{
          flex: 1,
          fontSize: 14,
          color: isEnabled ? darkColors.textSecondary : darkColors.textDisabled,
          fontWeight: isEnabled ? '500' : '400',
        }}
      >
        {label}
      </Text>
      {typeof value === 'string' && (
        <Text style={{ fontSize: 12, fontWeight: '600', color }}>
          {value}
        </Text>
      )}
    </View>
  );
}

// ─── PlanCard ─────────────────────────────────────────────────────────────────

interface PlanCardProps {
  plan: Plan;
  isActive: boolean;
  onSelect: () => void;
  delay?: number;
  priceLabel: string;
  priceNote: string;
}

function PlanCard({ plan, isActive, onSelect, delay = 0, priceLabel, priceNote }: PlanCardProps) {
  const info = PLANS[plan];
  const color = info.color;

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(380)}>
      <Pressable onPress={onSelect} className="active:opacity-90">
        <View
          style={{
            borderRadius: 20,
            borderWidth: isActive ? 2 : 1,
            borderColor: isActive ? color : `${color}44`,
            backgroundColor: isActive ? `${color}12` : 'rgba(33,24,96,0.6)',
            padding: 20,
            gap: 16,
            shadowColor: isActive ? color : 'transparent',
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: isActive ? 0.3 : 0,
            shadowRadius: 16,
            elevation: isActive ? 8 : 0,
          }}
        >
          {/* Header */}
          <View className="flex-row items-start justify-between">
            <View className="gap-1">
              <View className="flex-row items-center gap-2">
                {info.best && (
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: `${color}22`,
                      borderWidth: 1,
                      borderColor: `${color}55`,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color, letterSpacing: 0.8 }}>
                      ✦ BEST VALUE
                    </Text>
                  </View>
                )}
                {info.recommended && !info.best && (
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 6,
                      backgroundColor: `${color}22`,
                      borderWidth: 1,
                      borderColor: `${color}55`,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color, letterSpacing: 0.8 }}>
                      ★ POPULAR
                    </Text>
                  </View>
                )}
              </View>

              <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>
                {info.name}
              </Text>
              <Caption muted className="text-text-muted-d">{info.tagline}</Caption>
            </View>

            <View className="items-end">
              <Text style={{ fontSize: 22, fontWeight: '800', color }}>
                {priceLabel}
              </Text>
              <Caption muted className="text-text-muted-d">{priceNote}</Caption>
            </View>
          </View>

          {/* Features */}
          <View style={{ borderTopWidth: 1, borderColor: `${color}22`, paddingTop: 12, gap: 2 }}>
            {PLAN_FEATURES.map((feature) => (
              <FeatureRow
                key={feature.key}
                label={feature.label}
                value={feature[plan]}
                color={color}
              />
            ))}
          </View>

          {/* CTA */}
          <View>
            {isActive ? (
              <View
                style={{
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: `${color}22`,
                  borderWidth: 1.5,
                  borderColor: color,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 6,
                }}
              >
                <Ionicons name="checkmark-circle" size={16} color={color} />
                <Text style={{ fontSize: 14, fontWeight: '700', color }}>
                  Current Plan
                </Text>
              </View>
            ) : (
              <View
                style={{
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: plan === 'free' ? 'rgba(80,72,136,0.3)' : color,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: plan !== 'free' ? color : 'transparent',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.4,
                  shadowRadius: 10,
                  elevation: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    color: plan === 'free' ? darkColors.textMuted : '#FFFFFF',
                  }}
                >
                  {plan === 'free' ? 'Downgrade to Free' : `Choose ${info.name}`}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ─── PaywallScreen ────────────────────────────────────────────────────────────

export function PaywallScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { plan, setPlan } = useSubscriptionStore();
  const { currency, setCurrency } = useLocaleStore();

  const currencyConfig = CURRENCIES[currency];

  const handleSelectPlan = useCallback(
    (selected: Plan) => {
      if (selected === plan) return;

      const info = PLANS[selected];
      let price = '';
      if (selected === 'pro') price = currencyConfig.prices.pro + '/mo';
      else if (selected === 'premium') price = currencyConfig.prices.premium + '/mo';

      const message =
        selected === 'free'
          ? 'Switch to Free plan? Some features will be locked.'
          : `Switch to ${info.name} plan (${price})?`;

      Alert.alert('Change Plan', message, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          // 🔌 Replace with Stripe payment flow:
          //   const { error } = await stripe.initPaymentSheet({ ... })
          //   if (!error) setPlan(selected)
          onPress: () => {
            setPlan(selected);
            Alert.alert(
              'Plan Updated',
              selected === 'free'
                ? 'You are now on the Free plan.'
                : `${info.name} plan activated! ${selected === 'pro' ? '🎸' : '✦'}`,
            );
          },
        },
      ]);
    },
    [plan, setPlan, currencyConfig],
  );

  // Build price display per plan
  const getPriceLabel = (p: Plan) => {
    if (p === 'free') return 'Free';
    if (p === 'pro') return currencyConfig.prices.pro;
    return currencyConfig.prices.premium;
  };

  const getPriceNote = (p: Plan) => {
    if (p === 'free') return 'forever';
    return 'per month';
  };

  return (
    <View className="flex-1">
      <LinearGradient
        colors={['#1A1050', '#170D42', '#0F0830']}
        style={{ position: 'absolute', inset: 0 }}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 20,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <View className="flex-row items-center gap-3 mb-2">
            <Pressable
              onPress={() => router.back()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="active:opacity-70"
            >
              <Ionicons name="close" size={24} color={darkColors.textMuted} />
            </Pressable>
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginBottom: 6 }}>
            Choose Your Plan
          </Text>
          <Body muted className="text-text-muted-d">
            Unlock your full musical potential. Cancel anytime.
          </Body>
        </Animated.View>

        {/* Currency selector */}
        <Animated.View entering={FadeInDown.delay(50).duration(380)}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="cash-outline" size={13} color={darkColors.textMuted} />
              <Overline muted>Currency</Overline>
            </View>
            <CurrencySelector currency={currency} onSelect={setCurrency} />
          </View>
        </Animated.View>

        {/* Plan cards */}
        {(['premium', 'pro', 'free'] as Plan[]).map((p, i) => (
          <PlanCard
            key={p}
            plan={p}
            isActive={plan === p}
            onSelect={() => handleSelectPlan(p)}
            delay={80 + i * 80}
            priceLabel={getPriceLabel(p)}
            priceNote={getPriceNote(p)}
          />
        ))}

        {/* Footer note */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)}>
          <Caption muted className="text-text-muted-d text-center px-4">
            🔒 Payments processed securely via Stripe.
            {'\n'}Subscriptions renew automatically. Cancel anytime.
          </Caption>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
