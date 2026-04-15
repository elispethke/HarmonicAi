import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  Share,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MusicAnalysis, MusicSection, ALL_KEYS } from './types';
import { transposeAnalysis, exportToPdf, shareFile, buildPlainTextCifra } from '@/services';
import { useAnalysisStore, useSubscriptionStore } from '@/store';
import { planCanTranspose, planCanViewTablature, planCanShare, planCanExportPdf } from '@/features/subscription/types';
import { Card, ChordChip, PlanBadge } from '@/components/ui';
import { Text, Caption, Heading, Body, Overline, Label } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useThemeStore } from '@/store';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

// ─── StatBadge ────────────────────────────────────────────────────────────────

interface StatBadgeProps {
  label: string;
  value: string;
  color?: string;
  icon?: string;
}

function StatBadge({ label, value, color, icon }: StatBadgeProps) {
  const c = useThemeColors();
  const col = color ?? c.primary;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: `${col}18`,
        borderWidth: 1,
        borderColor: `${col}44`,
        borderRadius: 14,
        padding: 12,
        alignItems: 'center',
        gap: 4,
      }}
    >
      {icon && <Ionicons name={icon as any} size={16} color={col} />}
      <Text style={{ fontSize: 18, fontWeight: '800', color: col, letterSpacing: -0.5 }}>
        {value}
      </Text>
      <Caption muted className="text-text-muted-d text-center">{label}</Caption>
    </View>
  );
}

// ─── SectionRow ───────────────────────────────────────────────────────────────

interface SectionRowProps {
  section: MusicSection;
  index: number;
}

const SECTION_COLORS: Record<string, string> = {
  Intro:      '#8C84B8',
  Verse:      '#7763ED',
  'Pre-Chorus': '#9882F8',
  Chorus:     '#00D4FF',
  Bridge:     '#F5A623',
  Solo:       '#FF4D6A',
  Interlude:  '#00C896',
  Outro:      '#504888',
};

function SectionRow({ section, index }: SectionRowProps) {
  const c = useThemeColors();
  const [expanded, setExpanded] = useState(index === 0);
  const color = SECTION_COLORS[section.name] ?? c.primary;

  return (
    <Pressable
      onPress={() => setExpanded((v) => !v)}
      className="active:opacity-80"
    >
      <View className="gap-2">
        <View className="flex-row items-center justify-between py-1">
          <View className="flex-row items-center gap-2">
            <View
              style={{
                width: 3,
                height: 18,
                borderRadius: 2,
                backgroundColor: color,
              }}
            />
            <Text style={{ fontSize: 14, fontWeight: '700', color }}>
              {section.name}
            </Text>
            <Caption muted className="text-text-muted-d">
              {formatDuration(section.startTime * 1000)}
            </Caption>
          </View>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={c.textMuted}
          />
        </View>

        {expanded && (
          <Animated.View entering={FadeIn.duration(200)} className="flex-row flex-wrap gap-2 pl-4 pb-2">
            {section.chords.map((chord, i) => (
              <ChordChip key={`${chord}-${i}`} chord={chord} size="sm" />
            ))}
          </Animated.View>
        )}

        <View
          style={{ height: 1, backgroundColor: `${c.border}66`, marginLeft: 5 }}
        />
      </View>
    </Pressable>
  );
}

// ─── TransposeSheet ───────────────────────────────────────────────────────────

interface TransposeSheetProps {
  currentKey: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}

function TransposeSheet({ currentKey, onSelect, onClose }: TransposeSheetProps) {
  const c = useThemeColors();
  const isDark = useThemeStore((s) => s.isDark);
  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: isDark ? '#1E1452' : '#EDE8FF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: 1,
        borderColor: `${c.border}`,
        padding: 24,
        paddingBottom: 40,
        zIndex: 100,
      }}
    >
      <View className="flex-row items-center justify-between mb-6">
        <Heading className="text-text-primary-d">Transpose to…</Heading>
        <Pressable onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={22} color={c.textMuted} />
        </Pressable>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {ALL_KEYS.map((key) => (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            className="active:opacity-70"
          >
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 10,
                backgroundColor:
                  key === currentKey
                    ? `${c.primary}33`
                    : `${c.surface}CC`,
                borderWidth: 1,
                borderColor:
                  key === currentKey
                    ? c.primary
                    : `${c.border}`,
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: key === currentKey ? c.primaryLight : c.textSecondary,
                }}
              >
                {key}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ─── ExportTitleModal ─────────────────────────────────────────────────────────

interface ExportTitleModalProps {
  visible: boolean;
  defaultTitle: string;
  onConfirm: (title: string) => void;
  onCancel: () => void;
}

function ExportTitleModal({ visible, defaultTitle, onConfirm, onCancel }: ExportTitleModalProps) {
  const c = useThemeColors();
  const isDark = useThemeStore((s) => s.isDark);
  const [value, setValue] = useState(defaultTitle);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center',
                 backgroundColor: 'rgba(0,0,0,0.65)' }}
      >
        <View style={{
          width: '85%', borderRadius: 20,
          backgroundColor: isDark ? '#1E1452' : '#F5F3FF',
          borderWidth: 1, borderColor: c.border,
          padding: 24, gap: 16,
        }}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: c.textPrimary }}>
            Título do PDF
          </Text>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder="Nome da música (opcional)"
            placeholderTextColor={c.textMuted}
            autoFocus
            style={{
              borderWidth: 1.5, borderColor: c.border, borderRadius: 12,
              paddingHorizontal: 14, height: 48,
              fontSize: 15, color: c.textPrimary,
              backgroundColor: `${c.surface}CC`,
            }}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={onCancel}
              style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1,
                       borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, color: c.textMuted }}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => onConfirm(value.trim() || defaultTitle)}
              style={{ flex: 1, height: 44, borderRadius: 12,
                       backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFF' }}>Exportar PDF</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── ResultScreen ─────────────────────────────────────────────────────────────

export function ResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const c = useThemeColors();
  const isDark = useThemeStore((s) => s.isDark);

  const { current, setCurrent } = useAnalysisStore();
  const plan = useSubscriptionStore((s) => s.plan);

  const [showTranspose, setShowTranspose] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const analysis = current;

  const canTranspose = planCanTranspose(plan);
  const canTablature = planCanViewTablature(plan);
  const canShare = planCanShare(plan);
  const canPdf = planCanExportPdf(plan);

  const handleTranspose = useCallback(
    (targetKey: string) => {
      if (!analysis) return;
      const transposed = transposeAnalysis(analysis, targetKey);
      setCurrent(transposed);
      setShowTranspose(false);
    },
    [analysis, setCurrent],
  );

  const handleExportPdf = useCallback(() => {
    if (!analysis) return;
    setShowExportModal(true);
  }, [analysis]);

  const handleConfirmExport = useCallback(async (title: string) => {
    if (!analysis) return;
    setShowExportModal(false);
    setExporting(true);
    try {
      const result = await exportToPdf(analysis, { title });
      await shareFile(result.uri, result.filename);
    } catch {
      Alert.alert('Erro', 'Não foi possível exportar o PDF. Tente novamente.');
    } finally {
      setExporting(false);
    }
  }, [analysis]);

  const handleShare = useCallback(async () => {
    if (!analysis) return;
    const text = buildPlainTextCifra(analysis);
    await Share.share({ message: text, title: analysis.title ?? 'HarmoniqAI Cifra' });
  }, [analysis]);

  const handleCopyToClipboard = useCallback(async () => {
    if (!analysis?.fullCifra) return;
    await Share.share({ message: analysis.fullCifra });
  }, [analysis]);

  if (!analysis) {
    return (
      <View className="flex-1 items-center justify-center bg-background-d">
        <LinearGradient colors={['#1C1250', '#170D42']} style={{ position: 'absolute', inset: 0 }} />
        <Body muted className="text-text-muted-d">No analysis to display.</Body>
        <Button variant="ghost" size="md" onPress={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </View>
    );
  }

  const uniqueChords = analysis.chords
    ? [...new Set(analysis.chords.map((c) => c.chord))].slice(0, 12)
    : [];

  const gradColors = isDark
    ? (['#1C1250', '#170D42', '#0F0830'] as const)
    : (['#F5F3FF', '#EDE8FF', '#E8E0FF'] as const);

  return (
    <View className="flex-1">
      <LinearGradient
        colors={gradColors}
        style={{ position: 'absolute', inset: 0 }}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header bar ──────────────────────────────────────────────────── */}
        <View
          style={{
            paddingTop: insets.top + 12,
            paddingHorizontal: 20,
            paddingBottom: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            onPress={() => router.back()}
            className="active:opacity-70"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <View className="flex-row gap-3">
            {canShare && (
              <Pressable onPress={handleShare} className="active:opacity-70">
                <Ionicons name="share-outline" size={22} color={c.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>

        {/* ── Hero ────────────────────────────────────────────────────────── */}
        <Animated.View
          entering={FadeInDown.delay(0).duration(400)}
          style={{ paddingHorizontal: 20, marginBottom: 24 }}
        >
          {/* Source badge */}
          <View className="flex-row items-center gap-2 mb-3">
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor:
                  analysis.source === 'link'
                    ? 'rgba(255,77,77,0.15)'
                    : `${c.primary}22`,
                borderWidth: 1,
                borderColor:
                  analysis.source === 'link'
                    ? 'rgba(255,77,77,0.4)'
                    : `${c.primary}44`,
              }}
            >
              <Ionicons
                name={analysis.source === 'link' ? 'logo-youtube' : 'mic'}
                size={12}
                color={analysis.source === 'link' ? '#FF4D4D' : c.primaryLight}
              />
              <Text style={{ fontSize: 11, fontWeight: '600', color: analysis.source === 'link' ? '#FF7070' : c.primaryLight, letterSpacing: 0.5 }}>
                {analysis.source === 'link' ? 'YouTube' : 'Voice Recording'}
              </Text>
            </View>
          </View>

          {/* Title + artist */}
          <Text
            style={{ fontSize: 26, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginBottom: 4 }}
            numberOfLines={2}
          >
            {analysis.title ?? 'Vocal Recording'}
          </Text>
          {analysis.artist && (
            <Caption muted className="text-text-muted-d text-sm">
              {analysis.artist}
            </Caption>
          )}
        </Animated.View>

        {/* ── Stats row ───────────────────────────────────────────────────── */}
        <Animated.View
          entering={FadeInDown.delay(60).duration(400)}
          style={{ paddingHorizontal: 20, marginBottom: 24 }}
        >
          <View className="flex-row gap-3">
            <StatBadge
              label="Key"
              value={analysis.key}
              color={c.primary}
              icon="musical-notes"
            />
            {analysis.bpm && (
              <StatBadge
                label="BPM"
                value={String(analysis.bpm)}
                color={c.accent}
                icon="pulse"
              />
            )}
            <StatBadge
              label="Match"
              value={`${Math.round(analysis.confidence * 100)}%`}
              color={c.success}
              icon="checkmark-circle"
            />
          </View>
        </Animated.View>

        {/* ── Chord progression ──────────────────────────────────────────── */}
        {uniqueChords.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(100).duration(400)}
            style={{ marginBottom: 24 }}
          >
            <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
              <Overline muted className="text-text-muted-d">Chord Progression</Overline>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8, flexDirection: 'row' }}
            >
              {uniqueChords.map((chord, i) => (
                <ChordChip key={`${chord}-${i}`} chord={chord} size="lg" />
              ))}
            </ScrollView>
          </Animated.View>
        )}

        {/* ── Song structure ──────────────────────────────────────────────── */}
        {analysis.sections && analysis.sections.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(140).duration(400)}
            style={{ paddingHorizontal: 20, marginBottom: 24 }}
          >
            <Overline muted className="text-text-muted-d mb-3">Song Structure</Overline>
            <Card variant="default" className="gap-0 py-3">
              {analysis.sections.map((section, i) => (
                <SectionRow key={`${section.name}-${i}`} section={section} index={i} />
              ))}
            </Card>
          </Animated.View>
        )}

        {/* ── Cifra ───────────────────────────────────────────────────────── */}
        {analysis.fullCifra && (
          <Animated.View
            entering={FadeInDown.delay(180).duration(400)}
            style={{ paddingHorizontal: 20, marginBottom: 24 }}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Overline muted className="text-text-muted-d">Chord Sheet</Overline>
              <Pressable onPress={handleCopyToClipboard} className="active:opacity-70">
                <View className="flex-row items-center gap-1">
                  <Ionicons name="share-social-outline" size={14} color={c.primary} />
                  <Caption style={{ color: c.primaryLight, fontSize: 12 }}>Compartilhar</Caption>
                </View>
              </Pressable>
            </View>
            <Card variant="default">
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Text
                  style={{
                    fontSize: 13,
                    fontFamily: 'SpaceMono',
                    color: c.textSecondary,
                    lineHeight: 22,
                  }}
                >
                  {analysis.fullCifra}
                </Text>
              </ScrollView>
            </Card>
          </Animated.View>
        )}

        {/* ── Tablature ─────────────────────────────────────────────────── */}
        <Animated.View
          entering={FadeInDown.delay(220).duration(400)}
          style={{ paddingHorizontal: 20, marginBottom: 24 }}
        >
          <View className="flex-row items-center gap-2 mb-3">
            <Overline muted className="text-text-muted-d">Guitar Tablature</Overline>
            {!canTablature && <PlanBadge plan="premium" size="sm" />}
          </View>

          {canTablature && analysis.tablature ? (
            <Card variant="default">
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Text
                  style={{
                    fontSize: 12,
                    fontFamily: 'SpaceMono',
                    color: c.accent,
                    lineHeight: 20,
                  }}
                >
                  {analysis.tablature}
                </Text>
              </ScrollView>
            </Card>
          ) : (
            <Pressable onPress={() => router.push('/paywall')} className="active:opacity-80">
              <Card variant="outlined" className="items-center gap-2 py-6">
                <Ionicons name="lock-closed" size={24} color={c.accent} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: c.textSecondary }}>
                  Unlock Tablature
                </Text>
                <Caption muted className="text-text-muted-d text-center">
                  Available on Premium plan
                </Caption>
              </Card>
            </Pressable>
          )}
        </Animated.View>
      </ScrollView>

      {/* ── Fixed action bar ──────────────────────────────────────────────── */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 16,
          paddingTop: 16,
          backgroundColor: isDark ? 'rgba(23,13,66,0.96)' : 'rgba(237,232,255,0.96)',
          borderTopWidth: 1,
          borderTopColor: `${c.border}`,
          flexDirection: 'row',
          gap: 10,
        }}
      >
        {canPdf ? (
          <Button
            variant="secondary"
            size="md"
            loading={exporting}
            onPress={handleExportPdf}
            leftIcon={<Ionicons name="document-text-outline" size={16} color={c.primaryLight} />}
            fullWidth={false}
            style={{ flex: 1 }}
          >
            Export PDF
          </Button>
        ) : (
          <Pressable
            style={{ flex: 1 }}
            onPress={() => router.push('/paywall')}
            className="active:opacity-80"
          >
            <View
              style={{
                flex: 1,
                height: 44,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: `${c.border}`,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 6,
                backgroundColor: `${c.surface}99`,
              }}
            >
              <Ionicons name="lock-closed" size={14} color={c.textMuted} />
              <Text style={{ fontSize: 14, color: c.textMuted }}>Export PDF</Text>
            </View>
          </Pressable>
        )}

        {canTranspose ? (
          <Button
            variant="primary"
            size="md"
            onPress={() => setShowTranspose(true)}
            leftIcon={<Ionicons name="swap-vertical" size={16} color="#FFF" />}
            fullWidth={false}
            style={{ flex: 1 }}
          >
            Transpose
          </Button>
        ) : (
          <Pressable
            style={{ flex: 1 }}
            onPress={() => router.push('/paywall')}
            className="active:opacity-80"
          >
            <View
              style={{
                flex: 1,
                height: 44,
                borderRadius: 14,
                backgroundColor: `${c.primary}22`,
                borderWidth: 1,
                borderColor: `${c.primary}44`,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 6,
              }}
            >
              <Ionicons name="lock-closed" size={14} color={c.primaryLight} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: c.primaryLight }}>Transpose</Text>
            </View>
          </Pressable>
        )}
      </View>

      {/* ── Transpose sheet ────────────────────────────────────────────────── */}
      {showTranspose && (
        <>
          <Pressable
            style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)' }}
            onPress={() => setShowTranspose(false)}
          />
          <TransposeSheet
            currentKey={analysis.key}
            onSelect={handleTranspose}
            onClose={() => setShowTranspose(false)}
          />
        </>
      )}
    </View>
  );
}
