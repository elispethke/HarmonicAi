import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  Pressable,
  ScrollView,
  Clipboard,
  Alert,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { analyzeLink, isValidYouTubeUrl } from '@/services/analysisApi';
import { useAnalysisStore, useHistoryStore, useSubscriptionStore } from '@/store';
import { planHistoryLimit } from '@/features/subscription/types';
import { MusicAnalysis, LinkAnalysisStep } from './types';
import { Card, ChordChip } from '@/components/ui';
import {
  Text,
  Heading,
  Body,
  Caption,
  Label,
  Overline,
} from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { darkColors } from '@/theme/colors';

// ─── Progress steps ───────────────────────────────────────────────────────────

interface Step {
  key: LinkAnalysisStep;
  label: string;
}

const STEPS: Step[] = [
  { key: 'fetching',   label: 'Fetching video info'      },
  { key: 'extracting', label: 'Extracting audio'          },
  { key: 'analyzing',  label: 'Analyzing chords & key'   },
  { key: 'generating', label: 'Generating cifra & tabs'  },
];

const STEP_ORDER: LinkAnalysisStep[] = [
  'idle', 'validating', 'fetching', 'extracting', 'analyzing', 'generating', 'done', 'error',
];

function stepIndex(step: LinkAnalysisStep): number {
  return STEP_ORDER.indexOf(step);
}

// ─── ProgressStep ─────────────────────────────────────────────────────────────

interface ProgressStepProps {
  step: Step;
  current: LinkAnalysisStep;
}

function ProgressStep({ step, current }: ProgressStepProps) {
  const isActive = current === step.key;
  const isDone = stepIndex(current) > stepIndex(step.key);

  const spinValue = useSharedValue(0);

  React.useEffect(() => {
    if (isActive) {
      spinValue.value = withRepeat(
        withTiming(360, { duration: 1000, easing: Easing.linear }),
        -1, false,
      );
    } else {
      spinValue.value = 0;
    }
  }, [isActive]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinValue.value}deg` }],
  }));

  return (
    <View className="flex-row items-center gap-3">
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: isDone
            ? `${darkColors.success}22`
            : isActive
            ? `${darkColors.accent}22`
            : 'rgba(80,72,136,0.2)',
          borderWidth: 1.5,
          borderColor: isDone
            ? darkColors.success
            : isActive
            ? darkColors.accent
            : 'rgba(80,72,136,0.4)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isDone ? (
          <Ionicons name="checkmark" size={14} color={darkColors.success} />
        ) : isActive ? (
          <Animated.View style={spinStyle}>
            <Ionicons name="reload" size={12} color={darkColors.accent} />
          </Animated.View>
        ) : (
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: 'rgba(80,72,136,0.6)',
            }}
          />
        )}
      </View>

      <Text
        style={{
          fontSize: 14,
          fontWeight: isActive ? '600' : '400',
          color: isDone
            ? darkColors.success
            : isActive
            ? '#FFFFFF'
            : darkColors.textMuted,
        }}
      >
        {step.label}
      </Text>
    </View>
  );
}

// ─── HistoryItem ──────────────────────────────────────────────────────────────

interface HistoryItemProps {
  analysis: MusicAnalysis;
  onPress: () => void;
}

function HistoryItem({ analysis, onPress }: HistoryItemProps) {
  const timeAgo = getTimeAgo(analysis.createdAt);
  const chords = analysis.chords
    ? [...new Set(analysis.chords.slice(0, 3).map((c) => c.chord))]
    : [];

  return (
    <Pressable onPress={onPress} className="active:opacity-75">
      <Card variant="default" className="gap-2">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 gap-0.5">
            <View className="flex-row items-center gap-2">
              <Ionicons
                name={analysis.source === 'link' ? 'logo-youtube' : 'mic'}
                size={14}
                color={analysis.source === 'link' ? '#FF4D4D' : darkColors.primary}
              />
              <Text
                style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF' }}
                numberOfLines={1}
              >
                {analysis.title ?? 'Vocal Recording'}
              </Text>
            </View>
            {analysis.artist && (
              <Caption muted className="text-text-muted-d">{analysis.artist}</Caption>
            )}
          </View>
          <Caption muted className="text-text-muted-d ml-2">{timeAgo}</Caption>
        </View>

        <View className="flex-row items-center gap-3">
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 8,
              backgroundColor: `${darkColors.primary}22`,
              borderWidth: 1,
              borderColor: `${darkColors.primary}44`,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: darkColors.primaryLight }}>
              {analysis.key}
            </Text>
          </View>
          {chords.map((c, i) => (
            <Caption key={i} muted className="text-text-muted-d">{c}</Caption>
          ))}
        </View>
      </Card>
    </Pressable>
  );
}

function getTimeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── LinkAnalysisScreen ───────────────────────────────────────────────────────

export function LinkAnalysisScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { setCurrent } = useAnalysisStore();
  const { analyses, addAnalysis } = useHistoryStore();
  const plan = useSubscriptionStore((s) => s.plan);

  const [url, setUrl] = useState('');
  const [step, setStep] = useState<LinkAnalysisStep>('idle');
  const [urlError, setUrlError] = useState('');

  const isAnalyzing = !['idle', 'done', 'error'].includes(step);

  const handlePaste = useCallback(async () => {
    try {
      const text = await Clipboard.getString();
      if (text) setUrl(text.trim());
    } catch {
      // Clipboard not available
    }
  }, []);

  const handleAnalyze = useCallback(async () => {
    const trimmed = url.trim();

    if (!trimmed) {
      setUrlError('Please enter a YouTube URL');
      return;
    }

    if (!isValidYouTubeUrl(trimmed)) {
      setUrlError('Please enter a valid YouTube URL');
      return;
    }

    setUrlError('');

    try {
      // Simulate multi-step progress
      setStep('fetching');
      await new Promise((r) => setTimeout(r, 1200));
      setStep('extracting');
      await new Promise((r) => setTimeout(r, 1200));
      setStep('analyzing');
      await new Promise((r) => setTimeout(r, 1200));
      setStep('generating');

      const analysis = await analyzeLink(trimmed);

      setStep('done');

      // Save to stores
      setCurrent(analysis);
      const limit = planHistoryLimit(plan);
      if (limit !== 0) {
        addAnalysis(analysis, limit);
      }

      // Navigate to result
      router.push('/result');
    } catch {
      setStep('error');
      Alert.alert('Analysis Failed', 'Could not analyze this URL. Please try again.');
    }
  }, [url, plan, setCurrent, addAnalysis, router]);

  const linkHistory = analyses.filter((a) => a.source === 'link').slice(0, 5);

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
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)} className="mb-8">
          <View className="flex-row items-center gap-3 mb-1">
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: `${darkColors.accent}18`,
                borderWidth: 1,
                borderColor: `${darkColors.accent}44`,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="link" size={20} color={darkColors.accent} />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 }}>
              Link Analysis
            </Text>
          </View>
          <Caption muted className="text-text-muted-d ml-1">
            Paste any YouTube link to get the full cifra
          </Caption>
        </Animated.View>

        {/* URL Input */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)} className="mb-4">
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(33,24,96,0.8)',
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: urlError
                ? darkColors.error
                : url.length > 0
                ? `${darkColors.accent}66`
                : `${darkColors.border}`,
              paddingHorizontal: 16,
              paddingVertical: 4,
              gap: 10,
            }}
          >
            <Ionicons
              name="logo-youtube"
              size={20}
              color={url.length > 0 ? '#FF4D4D' : darkColors.textMuted}
            />
            <TextInput
              value={url}
              onChangeText={(t) => {
                setUrl(t);
                setUrlError('');
                if (step !== 'idle') setStep('idle');
              }}
              placeholder="youtube.com/watch?v=..."
              placeholderTextColor={darkColors.textMuted}
              selectionColor={darkColors.accent}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              onSubmitEditing={handleAnalyze}
              style={{
                flex: 1,
                height: 52,
                color: '#FFFFFF',
                fontSize: 15,
              }}
            />
            <Pressable
              onPress={handlePaste}
              className="active:opacity-70"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 8,
                  backgroundColor: `${darkColors.primary}22`,
                  borderWidth: 1,
                  borderColor: `${darkColors.primary}44`,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: darkColors.primaryLight }}>
                  Paste
                </Text>
              </View>
            </Pressable>
          </View>

          {urlError ? (
            <Caption style={{ color: darkColors.error, marginTop: 6, marginLeft: 4 }}>
              {urlError}
            </Caption>
          ) : null}
        </Animated.View>

        {/* Analyze button */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)} className="mb-8">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={isAnalyzing}
            onPress={handleAnalyze}
            rightIcon={!isAnalyzing ? <Ionicons name="arrow-forward" size={18} color="#FFF" /> : undefined}
          >
            {isAnalyzing ? 'Analyzing…' : 'Analyze Song'}
          </Button>
        </Animated.View>

        {/* Progress steps */}
        {isAnalyzing && (
          <Animated.View entering={FadeIn.duration(300)} className="mb-8">
            <Card variant="elevated" className="gap-4">
              <Overline muted className="text-text-muted-d">Processing</Overline>
              {STEPS.map((s) => (
                <ProgressStep key={s.key} step={s} current={step} />
              ))}
            </Card>
          </Animated.View>
        )}

        {/* Recent link analyses */}
        {linkHistory.length > 0 && !isAnalyzing && (
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <View className="flex-row items-center justify-between mb-3">
              <Overline muted className="text-text-muted-d">Recent Analyses</Overline>
            </View>
            <View className="gap-3">
              {linkHistory.map((a) => (
                <HistoryItem
                  key={a.id}
                  analysis={a}
                  onPress={() => {
                    setCurrent(a);
                    router.push('/result');
                  }}
                />
              ))}
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}
