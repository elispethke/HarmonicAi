import React, { useCallback } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MusicAnalysis } from './types';
import { useHistoryStore, useAnalysisStore, useSubscriptionStore } from '@/store';
import { planHistoryLimit } from '@/features/subscription/types';
import { Card, PlanBadge } from '@/components/ui';
import { Text, Caption, Heading, Body, Overline } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { darkColors } from '@/theme/colors';

// ─── HistoryCard ──────────────────────────────────────────────────────────────

interface HistoryCardProps {
  analysis: MusicAnalysis;
  onPress: () => void;
  onDelete: () => void;
  delay?: number;
}

function HistoryCard({ analysis, onPress, onDelete, delay = 0 }: HistoryCardProps) {
  const timeAgo = getTimeAgo(analysis.createdAt);
  const duration = analysis.durationMs ? formatDuration(analysis.durationMs) : null;
  const chordCount = analysis.chords ? new Set(analysis.chords.map((c) => c.chord)).size : 0;

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(350)}>
      <Pressable onPress={onPress} className="active:opacity-80">
        <Card variant="default" className="gap-3">
          <View className="flex-row items-start justify-between">
            {/* Left */}
            <View className="flex-1 gap-1">
              <View className="flex-row items-center gap-2">
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    backgroundColor:
                      analysis.source === 'link'
                        ? 'rgba(255,77,77,0.15)'
                        : `${darkColors.primary}22`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons
                    name={analysis.source === 'link' ? 'logo-youtube' : 'mic'}
                    size={14}
                    color={analysis.source === 'link' ? '#FF6060' : darkColors.primaryLight}
                  />
                </View>
                <Text
                  style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF', flex: 1 }}
                  numberOfLines={1}
                >
                  {analysis.title ?? 'Vocal Recording'}
                </Text>
              </View>

              {analysis.artist && (
                <Caption muted className="text-text-muted-d ml-10">
                  {analysis.artist}
                </Caption>
              )}
            </View>

            {/* Delete */}
            <Pressable
              onPress={onDelete}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="active:opacity-60 ml-2"
            >
              <Ionicons name="trash-outline" size={16} color={darkColors.textMuted} />
            </Pressable>
          </View>

          {/* Stats row */}
          <View className="flex-row items-center gap-3">
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: `${darkColors.primary}22`,
                borderWidth: 1,
                borderColor: `${darkColors.primary}44`,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: darkColors.primaryLight }}>
                {analysis.key}
              </Text>
            </View>

            {analysis.bpm && (
              <View className="flex-row items-center gap-1">
                <Ionicons name="pulse" size={12} color={darkColors.accent} />
                <Caption muted className="text-text-muted-d">{analysis.bpm} BPM</Caption>
              </View>
            )}

            {chordCount > 0 && (
              <Caption muted className="text-text-muted-d">{chordCount} chords</Caption>
            )}

            <Caption muted className="text-text-muted-d ml-auto">{timeAgo}</Caption>
          </View>

          {/* Confidence bar */}
          <View className="gap-1">
            <View className="flex-row justify-between">
              <Caption muted className="text-text-muted-d">Confidence</Caption>
              <Caption muted className="text-text-muted-d">
                {Math.round(analysis.confidence * 100)}%
              </Caption>
            </View>
            <View
              style={{
                height: 3,
                borderRadius: 2,
                backgroundColor: 'rgba(80,72,136,0.3)',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${Math.round(analysis.confidence * 100)}%`,
                  borderRadius: 2,
                  backgroundColor: darkColors.primary,
                }}
              />
            </View>
          </View>
        </Card>
      </Pressable>
    </Animated.View>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

interface EmptyStateProps {
  isLocked: boolean;
  onUpgrade: () => void;
  onStartAnalysis: () => void;
}

function EmptyState({ isLocked, onUpgrade, onStartAnalysis }: EmptyStateProps) {
  if (isLocked) {
    return (
      <View className="flex-1 items-center justify-center gap-5 px-8">
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            backgroundColor: `${darkColors.primary}22`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="lock-closed" size={30} color={darkColors.primary} />
        </View>
        <View className="items-center gap-2">
          <Heading className="text-text-primary-d text-center">History locked</Heading>
          <Body muted className="text-text-muted-d text-center">
            Upgrade to Pro to save and access your analysis history.
          </Body>
        </View>
        <Button variant="primary" size="lg" onPress={onUpgrade}>
          Upgrade to Pro
        </Button>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center gap-5 px-8">
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 20,
          backgroundColor: `${darkColors.primary}22`,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="musical-notes" size={30} color={darkColors.primary} />
      </View>
      <View className="items-center gap-2">
        <Heading className="text-text-primary-d text-center">No analyses yet</Heading>
        <Body muted className="text-text-muted-d text-center">
          Your analysis history will appear here after you analyze a song.
        </Body>
      </View>
      <Button variant="primary" size="lg" onPress={onStartAnalysis}>
        Analyze a Song
      </Button>
    </View>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getTimeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

// ─── HistoryScreen ────────────────────────────────────────────────────────────

export function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { analyses, removeAnalysis, clearHistory } = useHistoryStore();
  const { setCurrent } = useAnalysisStore();
  const plan = useSubscriptionStore((s) => s.plan);

  const limit = planHistoryLimit(plan);
  const isLocked = limit === 0;
  const isUnlimited = limit === -1;

  const handleView = useCallback(
    (analysis: MusicAnalysis) => {
      setCurrent(analysis);
      router.push('/result');
    },
    [setCurrent, router],
  );

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete Analysis', 'Remove this from your history?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => removeAnalysis(id) },
      ]);
    },
    [removeAnalysis],
  );

  const handleClearAll = useCallback(() => {
    Alert.alert('Clear History', 'Delete all saved analyses?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: clearHistory },
    ]);
  }, [clearHistory]);

  return (
    <View className="flex-1">
      <LinearGradient
        colors={['#1A1050', '#170D42', '#0F0830']}
        style={{ position: 'absolute', inset: 0 }}
      />

      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 }}>
            History
          </Text>
          {!isLocked && (
            <Caption muted className="text-text-muted-d">
              {isUnlimited
                ? `${analyses.length} analyses`
                : `${analyses.length} / ${limit} analyses`}
            </Caption>
          )}
        </View>

        {analyses.length > 0 && !isLocked && (
          <Pressable onPress={handleClearAll} className="active:opacity-70">
            <Caption style={{ color: darkColors.error, fontSize: 13 }}>Clear all</Caption>
          </Pressable>
        )}
      </View>

      {/* Content */}
      {isLocked || analyses.length === 0 ? (
        <EmptyState
          isLocked={isLocked}
          onUpgrade={() => router.push('/paywall')}
          onStartAnalysis={() => router.push('/')}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
            gap: 12,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Pro limit bar */}
          {!isUnlimited && (
            <Animated.View entering={FadeInDown.duration(300)}>
              <View
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: `${darkColors.primary}15`,
                  borderWidth: 1,
                  borderColor: `${darkColors.primary}33`,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(80,72,136,0.3)' }}>
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.min((analyses.length / limit) * 100, 100)}%`,
                      borderRadius: 2,
                      backgroundColor: analyses.length >= limit ? darkColors.warning : darkColors.primary,
                    }}
                  />
                </View>
                <Caption muted className="text-text-muted-d">
                  {analyses.length}/{limit}
                </Caption>
                <Pressable onPress={() => router.push('/paywall')} className="active:opacity-70">
                  <Caption style={{ color: darkColors.primaryLight, fontSize: 12 }}>Upgrade</Caption>
                </Pressable>
              </View>
            </Animated.View>
          )}

          {analyses.map((a, i) => (
            <HistoryCard
              key={a.id}
              analysis={a}
              onPress={() => handleView(a)}
              onDelete={() => handleDelete(a.id)}
              delay={i * 50}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
