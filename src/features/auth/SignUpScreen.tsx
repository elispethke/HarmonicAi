import React, { useRef, useCallback, useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  Easing,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signUpWithEmail } from '@/services/authApi';
import { useAuthStore } from '@/store';
import { LogoMark, Input, Button } from '@/components/ui';
import { Display, Body, Caption, Text } from '@/components/ui/Typography';
import { darkColors } from '@/theme/colors';

interface FormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(v: FormValues): FormErrors {
  const e: FormErrors = {};
  if (!v.name.trim()) e.name = 'Name is required';
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email';
  if (!v.password) e.password = 'Password is required';
  else if (v.password.length < 6) e.password = 'At least 6 characters';
  if (v.password !== v.confirmPassword) e.confirmPassword = "Passwords don't match";
  return e;
}

export function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setUser } = useAuthStore();

  const [values, setValues] = useState<FormValues>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const passRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  const shake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-10, { duration: 55, easing: Easing.out(Easing.quad) }),
      withTiming(10, { duration: 55 }),
      withTiming(-7, { duration: 55 }),
      withTiming(7, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  }, []);

  const setField = useCallback((field: keyof FormValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (touched[field]) {
      setErrors((e) => {
        const next = { ...e };
        delete next[field];
        return next;
      });
    }
  }, [touched]);

  const touchField = useCallback((field: keyof FormValues) => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((e) => ({ ...e, [field]: validate(values)[field] }));
  }, [values]);

  const handleSubmit = useCallback(async () => {
    setTouched({ name: true, email: true, password: true, confirmPassword: true });
    const errs = validate(values);
    setErrors(errs);

    if (Object.keys(errs).length > 0) {
      shake();
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpWithEmail({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      setUser(result.user);
      router.replace('/(tabs)');
    } catch {
      setErrors({ email: 'Sign up failed. Please try again.' });
      shake();
    } finally {
      setSubmitting(false);
    }
  }, [values, shake, setUser, router]);

  return (
    <View className="flex-1">
      <LinearGradient
        colors={['#1C1250', '#170D42', '#0F0830']}
        style={{ position: 'absolute', inset: 0 }}
      />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 24,
              paddingHorizontal: 24,
              justifyContent: 'center',
              gap: 0,
            }}
          >
            {/* Back */}
            <Pressable
              onPress={() => router.back()}
              className="active:opacity-70 self-start mb-6"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="arrow-back" size={24} color={darkColors.textMuted} />
            </Pressable>

            {/* Branding */}
            <Animated.View entering={FadeInDown.delay(0).duration(400)} className="items-center mb-8">
              <LogoMark size={56} animate={false} glowIntensity="subtle" />
            </Animated.View>

            {/* Title */}
            <Animated.View entering={FadeInDown.delay(60).duration(400)} className="gap-2 mb-8">
              <Display
                style={{
                  color: '#FFFFFF',
                  fontSize: 30,
                  fontWeight: '800',
                  letterSpacing: -0.8,
                }}
              >
                Create account
              </Display>
              <Body muted className="text-text-muted-d">
                Join HarmoniqAI and start analyzing music today.
              </Body>
            </Animated.View>

            {/* Form */}
            <Animated.View entering={FadeInDown.delay(100).duration(400)} style={shakeStyle} className="gap-4 mb-6">
              <Input
                label="Full name"
                placeholder="Your name"
                value={values.name}
                onChangeText={(t) => setField('name', t)}
                onBlur={() => touchField('name')}
                error={touched.name ? errors.name : undefined}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                blurOnSubmit={false}
                leftIcon={<Ionicons name="person-outline" size={18} color={darkColors.textMuted} />}
              />

              <Input
                ref={emailRef}
                label="Email"
                placeholder="you@example.com"
                value={values.email}
                onChangeText={(t) => setField('email', t)}
                onBlur={() => touchField('email')}
                error={touched.email ? errors.email : undefined}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => passRef.current?.focus()}
                blurOnSubmit={false}
                leftIcon={<Ionicons name="mail-outline" size={18} color={darkColors.textMuted} />}
              />

              <Input
                ref={passRef}
                label="Password"
                placeholder="6+ characters"
                value={values.password}
                onChangeText={(t) => setField('password', t)}
                onBlur={() => touchField('password')}
                error={touched.password ? errors.password : undefined}
                secureTextEntry={!showPass}
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
                blurOnSubmit={false}
                leftIcon={<Ionicons name="lock-closed-outline" size={18} color={darkColors.textMuted} />}
                rightIcon={
                  <Ionicons
                    name={showPass ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={darkColors.textMuted}
                  />
                }
                onRightIconPress={() => setShowPass((v) => !v)}
              />

              <Input
                ref={confirmRef}
                label="Confirm password"
                placeholder="Repeat your password"
                value={values.confirmPassword}
                onChangeText={(t) => setField('confirmPassword', t)}
                onBlur={() => touchField('confirmPassword')}
                error={touched.confirmPassword ? errors.confirmPassword : undefined}
                secureTextEntry={!showConfirm}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                leftIcon={<Ionicons name="lock-closed-outline" size={18} color={darkColors.textMuted} />}
                rightIcon={
                  <Ionicons
                    name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={darkColors.textMuted}
                  />
                }
                onRightIconPress={() => setShowConfirm((v) => !v)}
              />
            </Animated.View>

            {/* Submit */}
            <Animated.View entering={FadeInDown.delay(160).duration(400)} className="gap-4">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={submitting}
                onPress={handleSubmit}
              >
                Create Account
              </Button>

              <Caption muted className="text-text-muted-d text-center text-xs">
                By creating an account you agree to our{' '}
                <Text style={{ color: darkColors.primaryLight, fontSize: 12 }}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={{ color: darkColors.primaryLight, fontSize: 12 }}>Privacy Policy</Text>
              </Caption>
            </Animated.View>

            {/* Sign in link */}
            <Animated.View entering={FadeInDown.delay(200).duration(400)}>
              <View className="flex-row justify-center items-center gap-1 mt-6">
                <Body muted className="text-text-muted-d">Already have an account?</Body>
                <Pressable onPress={() => router.back()} className="active:opacity-60">
                  <Text
                    style={{ fontSize: 16, fontWeight: '600', color: darkColors.primary }}
                  >
                    Sign In
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
