import React, { useCallback, useRef } from 'react'
import {
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  Easing,
  FadeInDown,
} from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { signInWithEmail, signInWithGoogle, signInWithApple } from '@/services/authApi'
import { useAuthStore } from '@/store/useAuthStore'
import { LogoMark, Input, Button } from '@/components/ui'
import { Display, Body, Caption, Text } from '@/components/ui/Typography'
import { darkColors } from '@/theme/colors'
import { useLoginForm } from './hooks/useLoginForm'

// ─── Social button ─────────────────────────────────────────────────────────────

interface SocialBtnProps {
  provider: 'google' | 'apple'
  onPress: () => void
  loading?: boolean
}

function SocialBtn({ provider, onPress, loading }: SocialBtnProps) {
  const isGoogle = provider === 'google'
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      className="active:opacity-75"
    >
      <View
        style={{
          height: 50,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: `${darkColors.border}`,
          backgroundColor: 'rgba(33,24,96,0.5)',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <Ionicons
          name={isGoogle ? 'logo-google' : 'logo-apple'}
          size={20}
          color={isGoogle ? '#DB4437' : '#FFFFFF'}
        />
        <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF' }}>
          Continue with {isGoogle ? 'Google' : 'Apple'}
        </Text>
      </View>
    </Pressable>
  )
}

// ─── Divider ──────────────────────────────────────────────────────────────────

function OrDivider() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: `${darkColors.border}` }} />
      <Caption muted className="text-text-muted-d">or</Caption>
      <View style={{ flex: 1, height: 1, backgroundColor: `${darkColors.border}` }} />
    </View>
  )
}

// ─── LoginScreen ──────────────────────────────────────────────────────────────

export function LoginScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { setUser, setGuest } = useAuthStore()

  const form = useLoginForm()
  const passwordRef = useRef<TextInput>(null)

  const shakeX = useSharedValue(0)
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }))
  const shake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-10, { duration: 55, easing: Easing.out(Easing.quad) }),
      withTiming(10, { duration: 55 }),
      withTiming(-7, { duration: 55 }),
      withTiming(7, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    )
  }, [])

  const handleEmailLogin = useCallback(async () => {
    await form.submit(async (values) => {
      const result = await signInWithEmail(values)
      setUser(result.user)
      router.replace('/(tabs)')
    })
    if (!form.isValid) shake()
  }, [form, setUser, router, shake])

  const handleGoogle = useCallback(async () => {
    try {
      const result = await signInWithGoogle()
      setUser(result.user)
      router.replace('/(tabs)')
    } catch { /* ignore */ }
  }, [setUser, router])

  const handleApple = useCallback(async () => {
    try {
      const result = await signInWithApple()
      setUser(result.user)
      router.replace('/(tabs)')
    } catch { /* ignore */ }
  }, [setUser, router])

  // ⚠️ Dev bypass — enters the app as guest, no auth required
  const handleGuest = useCallback(() => {
    setGuest()
    router.replace('/(tabs)')
  }, [setGuest, router])

  return (
    <View className="flex-1">
      <LinearGradient
        colors={['#1C1250', '#170D42', '#0F0830']}
        style={{ position: 'absolute', inset: 0 }}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              flex: 1,
              paddingTop: insets.top + 24,
              paddingBottom: insets.bottom + 32,
              paddingHorizontal: 24,
              justifyContent: 'center',
              gap: 0,
            }}
          >
            {/* Logo + branding */}
            <Animated.View
              entering={FadeInDown.delay(0).duration(500)}
              style={{ alignItems: 'center', gap: 16, marginBottom: 40 }}
            >
              <LogoMark size={68} animate glowIntensity="normal" />
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text
                  style={{
                    fontSize: 26,
                    fontWeight: '800',
                    color: '#FFFFFF',
                    letterSpacing: -0.6,
                  }}
                >
                  HarmoniqAI
                </Text>
                <Caption muted className="text-text-muted-d tracking-widest text-2xs uppercase">
                  Musical Intelligence
                </Caption>
              </View>
            </Animated.View>

            {/* Title */}
            <Animated.View entering={FadeInDown.delay(80).duration(400)} className="gap-1 mb-7">
              <Display
                style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.8 }}
              >
                Welcome back
              </Display>
              <Body muted className="text-text-muted-d">
                Sign in to continue your musical journey
              </Body>
            </Animated.View>

            {/* Social auth */}
            <Animated.View entering={FadeInDown.delay(120).duration(400)} className="gap-3 mb-5">
              <SocialBtn provider="google" onPress={handleGoogle} />
              <SocialBtn provider="apple" onPress={handleApple} />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(160).duration(400)} className="mb-5">
              <OrDivider />
            </Animated.View>

            {/* Email form */}
            <Animated.View
              entering={FadeInDown.delay(200).duration(400)}
              style={shakeStyle}
              className="gap-4 mb-6"
            >
              <Input
                label="Email"
                placeholder="you@example.com"
                value={form.values.email}
                onChangeText={(v) => form.setField('email', v)}
                onBlur={() => form.touchField('email')}
                error={form.touched.email ? form.errors.email : undefined}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                blurOnSubmit={false}
                leftIcon={<Ionicons name="mail-outline" size={18} color={darkColors.textMuted} />}
              />

              <Input
                ref={passwordRef}
                label="Password"
                placeholder="••••••••"
                value={form.values.password}
                onChangeText={(v) => form.setField('password', v)}
                onBlur={() => form.touchField('password')}
                error={form.touched.password ? form.errors.password : undefined}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleEmailLogin}
                leftIcon={<Ionicons name="lock-closed-outline" size={18} color={darkColors.textMuted} />}
              />

              <Pressable
                onPress={() => {}}
                className="self-end active:opacity-60"
                hitSlop={{ top: 8, bottom: 8, left: 16, right: 0 }}
              >
                <Caption style={{ color: darkColors.primaryLight, fontSize: 13 }}>
                  Forgot password?
                </Caption>
              </Pressable>
            </Animated.View>

            {/* Sign in button */}
            <Animated.View entering={FadeInDown.delay(240).duration(400)} className="gap-4">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={form.submitting}
                onPress={handleEmailLogin}
              >
                Sign In
              </Button>

              {/* ⚠️ Dev bypass — remove before production */}
              <Pressable onPress={handleGuest} className="active:opacity-70">
                <View
                  style={{
                    height: 44,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: `${darkColors.warning}66`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 8,
                  }}
                >
                  <Ionicons name="flash" size={16} color={darkColors.warning} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: darkColors.warning }}>
                    Enter as Guest (Dev Mode)
                  </Text>
                </View>
              </Pressable>
            </Animated.View>

            {/* Sign up link */}
            <Animated.View entering={FadeInDown.delay(280).duration(400)}>
              <View className="flex-row justify-center items-center gap-1 mt-6">
                <Body muted className="text-text-muted-d">Don't have an account?</Body>
                <Pressable
                  onPress={() => router.push('/signup')}
                  className="active:opacity-60"
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                >
                  <Text
                    style={{ fontSize: 16, fontWeight: '700', color: darkColors.primary }}
                  >
                    Sign Up
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  )
}
