import '../../global.css'
import FontAwesome from '@expo/vector-icons/FontAwesome'
import { useFonts } from 'expo-font'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { View } from 'react-native'
import 'react-native-reanimated'

import { useOnboardingStorage } from '@/features/onboarding/hooks/useOnboardingStorage'
import { useThemeStore } from '@/store/useThemeStore'
import { useHistoryStore } from '@/store/useHistoryStore'
import { useLocaleStore } from '@/store/useLocaleStore'

export { ErrorBoundary } from 'expo-router'

export const unstable_settings = {
  initialRouteName: 'onboarding',
}

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceMono: require('../../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  })

  const hydrateTheme = useThemeStore((s) => s.hydrate)
  const hydrateHistory = useHistoryStore((s) => s.hydrate)
  const hydrateLocale = useLocaleStore((s) => s.hydrate)

  useEffect(() => {
    hydrateTheme()
    hydrateHistory()
    hydrateLocale()
  }, [])

  useEffect(() => {
    if (fontError) throw fontError
  }, [fontError])

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync()
  }, [fontsLoaded])

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#170D42' }} />
  }

  return <RootLayoutNav />
}

function RootLayoutNav() {
  const router = useRouter()
  const segments = useSegments()
  const { completed, loading } = useOnboardingStorage()
  const isDark = useThemeStore((s) => s.isDark)

  useEffect(() => {
    if (loading) return

    const current = segments[0] as string | undefined
    const inOnboarding = current === 'onboarding'
    const inAuth = current === 'login' || current === 'signup'
    const inTabs = current === '(tabs)'
    const inAllowed = inOnboarding || inAuth || inTabs ||
      current === 'result' || current === 'paywall' ||
      current === 'modal' || current === '+not-found'

    // Se não completou onboarding e não está em onboarding nem em auth, redireciona
    if (!completed && !inOnboarding && !inAuth) {
      router.replace('/onboarding')
      return
    }

    // Se completou e está em rota inválida, manda pro login
    if (completed && !inAllowed) {
      router.replace('/login')
    }
  }, [completed, loading, segments])

  if (loading) {
    return <View style={{ flex: 1, backgroundColor: '#170D42' }} />
  }

  return (
    // The `dark` class enables NativeWind dark: prefix styles app-wide
    <View className={`flex-1 ${isDark ? 'dark' : ''}`}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="result"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="paywall"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="modal"
          options={{ presentation: 'modal', headerShown: true }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
    </View>
  )
}
