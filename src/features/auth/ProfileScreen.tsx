import React, { useCallback, useState } from 'react';
import {
  View, ScrollView, Pressable, Switch, Alert, Modal,
  TextInput, Linking,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore, useSubscriptionStore, useThemeStore } from '@/store';
import { PLANS, Plan } from '@/features/subscription/types';
import { PlanBadge } from '@/components/ui/PlanBadge';
import { Text, Caption, Overline } from '@/components/ui/Typography';
import { Button } from '@/components/ui/Button';
import { useThemeColors } from '@/hooks/useThemeColors';

// ─── SettingRow ───────────────────────────────────────────────────────────────

interface SettingRowProps {
  icon: string;
  label: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

function SettingRow({ icon, label, onPress, rightElement, destructive = false }: SettingRowProps) {
  const c = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      className="active:opacity-70"
      disabled={!onPress && !rightElement}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, gap: 14 }}>
        <View
          style={{
            width: 36, height: 36, borderRadius: 10,
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: destructive ? 'rgba(255,77,106,0.12)' : `${c.primary}18`,
          }}
        >
          <Ionicons name={icon as any} size={18} color={destructive ? c.error : c.primaryLight} />
        </View>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: c.textPrimary }}>
          {label}
        </Text>
        {rightElement ?? (onPress && (
          <Ionicons name="chevron-forward" size={16} color={c.textMuted} />
        ))}
      </View>
    </Pressable>
  );
}

function SectionDivider({ label }: { label: string }) {
  return (
    <View style={{ paddingTop: 24, paddingBottom: 6 }}>
      <Overline muted className="text-text-muted-d">{label}</Overline>
    </View>
  );
}

// ─── ModalSheet ───────────────────────────────────────────────────────────────

interface ModalSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

function ModalSheet({ visible, onClose, title, children }: ModalSheetProps) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const isDark = useThemeStore((s) => s.isDark);
  const gradColors = isDark
    ? (['#1A1050', '#170D42', '#0F0830'] as const)
    : (['#F5F3FF', '#EDE8FF', '#E0D8FF'] as const);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 8 }}>
        <LinearGradient colors={gradColors} style={{ position: 'absolute', inset: 0 }} />
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 20, paddingBottom: 16,
          borderBottomWidth: 1, borderBottomColor: c.border, marginBottom: 8,
        }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: c.textPrimary }}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12} style={{ padding: 4 }}>
            <Ionicons name="close" size={22} color={c.textMuted} />
          </Pressable>
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 32, gap: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── EditProfileModal ─────────────────────────────────────────────────────────

function EditProfileModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useThemeColors();
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  const handleSave = useCallback(() => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter your name.');
      return;
    }
    updateUser?.({ name: name.trim(), email: email.trim() });
    Alert.alert('Saved', 'Your profile has been updated.');
    onClose();
  }, [name, email, updateUser, onClose]);

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Edit Profile">
      <View style={{ gap: 6 }}>
        <Caption muted style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8 }}>
          Full Name
        </Caption>
        <TextInput
          style={{
            height: 50, borderRadius: 12, borderWidth: 1.5,
            borderColor: c.border, backgroundColor: `${c.surface}CC`,
            paddingHorizontal: 16, fontSize: 16, color: c.textPrimary,
          }}
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={c.textMuted}
          autoCapitalize="words"
          returnKeyType="next"
        />
      </View>
      <View style={{ gap: 6 }}>
        <Caption muted style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8 }}>
          Email
        </Caption>
        <TextInput
          style={{
            height: 50, borderRadius: 12, borderWidth: 1.5,
            borderColor: c.border, backgroundColor: `${c.surface}CC`,
            paddingHorizontal: 16, fontSize: 16, color: c.textPrimary,
          }}
          value={email}
          onChangeText={setEmail}
          placeholder="your@email.com"
          placeholderTextColor={c.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="done"
        />
      </View>
      <Button variant="primary" size="lg" onPress={handleSave}>
        Save Changes
      </Button>
    </ModalSheet>
  );
}

// ─── NotificationsModal ───────────────────────────────────────────────────────

function NotificationsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useThemeColors();
  const [practiceReminder, setPracticeReminder] = useState(true);
  const [newFeatures, setNewFeatures] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [promotions, setPromotions] = useState(false);

  const notifItems: { label: string; sub: string; value: boolean; set: (v: boolean) => void }[] = [
    { label: 'Practice Reminders', sub: 'Daily reminder to keep your streak', value: practiceReminder, set: setPracticeReminder },
    { label: 'New Features', sub: 'Be first to know about updates', value: newFeatures, set: setNewFeatures },
    { label: 'Weekly Digest', sub: 'Summary of your analyses', value: weeklyDigest, set: setWeeklyDigest },
    { label: 'Promotions', sub: 'Special offers and discounts', value: promotions, set: setPromotions },
  ];

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Notifications">
      <View style={{
        backgroundColor: `${c.surface}CC`, borderRadius: 16,
        borderWidth: 1, borderColor: c.border, padding: 16, gap: 4,
      }}>
        {notifItems.map((item, i) => (
          <React.Fragment key={item.label}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: c.textPrimary }}>{item.label}</Text>
                <Caption muted>{item.sub}</Caption>
              </View>
              <Switch
                value={item.value}
                onValueChange={item.set}
                trackColor={{ false: c.muted, true: `${c.primary}66` }}
                thumbColor={item.value ? c.primary : c.textDisabled}
              />
            </View>
            {i < notifItems.length - 1 && (
              <View style={{ height: 1, backgroundColor: `${c.border}66` }} />
            )}
          </React.Fragment>
        ))}
      </View>
      <Caption muted style={{ textAlign: 'center', paddingHorizontal: 16 }}>
        You can also manage notifications in your device Settings → HarmoniqAI.
      </Caption>
    </ModalSheet>
  );
}

// ─── HelpModal ────────────────────────────────────────────────────────────────

function HelpModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useThemeColors();

  const faq = [
    {
      q: 'How accurate is the key detection?',
      a: 'HarmoniqAI uses advanced pitch analysis to detect your vocal key with 90–97% accuracy. For best results, sing a full phrase of 5–10 seconds clearly, without background noise.',
    },
    {
      q: 'Why does the chord progression not match exactly?',
      a: 'Chord recognition works best with recorded audio. In voice mode, we detect the key and infer the most common progressions. Link analysis (YouTube) provides exact chord data by processing the full audio.',
    },
    {
      q: 'How do I transpose a song?',
      a: 'Open any analysis result and tap the Transpose button. Select your target key. Available on Premium plan.',
    },
    {
      q: 'Can I export and share the chord sheet?',
      a: 'Yes! After analysis, tap "Export PDF" to generate a professional chord sheet. You can share it via WhatsApp, email, or any other app. Available on Pro and Premium plans.',
    },
    {
      q: 'What is the Metronome feature?',
      a: 'The metronome is accessible from any analysis result. It syncs to the detected BPM and uses haptic feedback to keep you in time during practice or rehearsal.',
    },
    {
      q: 'How do I cancel my subscription?',
      a: 'On iOS, go to Settings → Your Name → Subscriptions → HarmoniqAI. On Android, go to Google Play → Subscriptions. You can cancel at any time and keep access until the end of the billing period.',
    },
  ];

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Help & Support">
      <View style={{
        backgroundColor: `${c.surface}CC`, borderRadius: 16,
        borderWidth: 1, borderColor: c.border, padding: 16, gap: 8,
      }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: c.textPrimary, marginBottom: 4 }}>
          Contact Support
        </Text>
        <Caption muted style={{ marginBottom: 8 }}>
          Our team responds within 24 hours on business days.
        </Caption>
        <Button
          variant="primary"
          size="md"
          onPress={() => Linking.openURL('mailto:support@harmoniqai.app?subject=HarmoniqAI%20Support')}
          leftIcon={<Ionicons name="mail-outline" size={16} color="#fff" />}
        >
          support@harmoniqai.app
        </Button>
      </View>

      <Text style={{ fontSize: 16, fontWeight: '700', color: c.textPrimary, marginTop: 8 }}>
        Frequently Asked Questions
      </Text>
      {faq.map((item, i) => (
        <View key={i} style={{
          backgroundColor: `${c.surface}99`, borderRadius: 12,
          borderWidth: 1, borderColor: `${c.border}66`,
          padding: 14, gap: 6,
        }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.primaryLight }}>{item.q}</Text>
          <Caption muted style={{ lineHeight: 20 }}>{item.a}</Caption>
        </View>
      ))}
    </ModalSheet>
  );
}

// ─── PrivacyModal ─────────────────────────────────────────────────────────────

function PrivacyModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const c = useThemeColors();

  const sections = [
    {
      title: '1. Information We Collect',
      body: 'We collect information you provide directly: name, email address, and payment information when you subscribe. We also collect audio recordings you submit for analysis — these are processed in real time and not stored permanently on our servers. Usage data (features accessed, session duration) is collected anonymously to improve the product.',
    },
    {
      title: '2. How We Use Your Information',
      body: 'Your data is used to provide and improve HarmoniqAI services, process payments, send service-related communications, and respond to support requests. We do not sell your personal information to third parties. Audio recordings are analyzed solely to provide the key detection and chord analysis features.',
    },
    {
      title: '3. Audio Data',
      body: 'Voice recordings are transmitted securely to our servers for analysis and deleted immediately after processing. We do not retain your audio data. Analysis results (key, chords, BPM) may be stored locally on your device if you choose to save them to your history.',
    },
    {
      title: '4. Third-Party Services',
      body: 'We use Stripe for payment processing — your payment data is handled directly by Stripe and subject to their privacy policy. We use Supabase for backend infrastructure. Analytics are powered by an anonymized, GDPR-compliant solution.',
    },
    {
      title: '5. Data Retention',
      body: 'We retain your account information for as long as your account is active. You may request deletion of your account and associated data at any time by contacting support@harmoniqai.app.',
    },
    {
      title: '6. Your Rights',
      body: 'Under GDPR and applicable laws, you have the right to access, correct, or delete your personal data; object to processing; and data portability. To exercise these rights, contact us at support@harmoniqai.app.',
    },
    {
      title: '7. Security',
      body: 'We implement industry-standard security measures including TLS encryption for all data in transit, encrypted storage, and regular security audits. However, no system is 100% secure and we cannot guarantee absolute security.',
    },
    {
      title: '8. Children',
      body: 'HarmoniqAI is not directed at children under 13. We do not knowingly collect personal information from children under 13.',
    },
    {
      title: '9. Changes to This Policy',
      body: 'We may update this Privacy Policy from time to time. We will notify you of material changes via email or in-app notification. Continued use of the service after changes constitutes acceptance of the updated policy.',
    },
    {
      title: '10. Contact',
      body: 'For privacy-related questions or data requests, contact us at support@harmoniqai.app or write to HarmoniqAI, Privacy Team.',
    },
  ];

  return (
    <ModalSheet visible={visible} onClose={onClose} title="Privacy Policy">
      <Caption muted style={{ fontStyle: 'italic' }}>
        Last updated: January 2025
      </Caption>
      <Caption muted style={{ lineHeight: 20 }}>
        HarmoniqAI ("we", "our", or "us") is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your information when you use our mobile application.
      </Caption>
      {sections.map((s, i) => (
        <View key={i} style={{ gap: 6, paddingTop: 4 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.textPrimary }}>{s.title}</Text>
          <Caption muted style={{ lineHeight: 20 }}>{s.body}</Caption>
        </View>
      ))}
    </ModalSheet>
  );
}

// ─── ProfileScreen ────────────────────────────────────────────────────────────

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const c = useThemeColors();

  const { user, isGuest, signOut } = useAuthStore();
  const { plan, setPlan } = useSubscriptionStore();
  const { isDark, toggle } = useThemeStore();

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const planInfo = PLANS[plan];

  const gradColors = isDark
    ? (['#1A1050', '#170D42', '#0F0830'] as const)
    : (['#F5F3FF', '#EDE8FF', '#E0D8FF'] as const);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          signOut();
          router.replace('/login');
        },
      },
    ]);
  }, [signOut, router]);

  const handleDevSwitchPlan = useCallback(
    (p: Plan) => {
      setPlan(p);
      Alert.alert('Dev Mode', `Switched to ${PLANS[p].name} plan`);
    },
    [setPlan],
  );

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'G';

  return (
    <View className="flex-1">
      <LinearGradient colors={gradColors} style={{ position: 'absolute', inset: 0 }} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Avatar ─────────────────────────────────────────────────────── */}
        <Animated.View
          entering={FadeInDown.delay(0).duration(400)}
          style={{ alignItems: 'center', gap: 12, marginBottom: 28 }}
        >
          <View style={{
            width: 80, height: 80, borderRadius: 24,
            backgroundColor: `${c.primary}33`,
            borderWidth: 2, borderColor: `${c.primary}66`,
            alignItems: 'center', justifyContent: 'center',
            shadowColor: c.primary, shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.4, shadowRadius: 16, elevation: 8,
          }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: c.primaryLight }}>
              {initials}
            </Text>
          </View>
          <View className="items-center gap-1">
            <Text style={{ fontSize: 20, fontWeight: '700', color: c.textPrimary }}>
              {isGuest ? 'Guest User' : (user?.name ?? 'User')}
            </Text>
            {!isGuest && user?.email && (
              <Caption muted className="text-text-muted-d">{user.email}</Caption>
            )}
            <View style={{ marginTop: 4 }}>
              <PlanBadge plan={plan} size="md" />
            </View>
          </View>
        </Animated.View>

        {/* ── Subscription card ────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)} style={{ marginBottom: 8 }}>
          <View style={{
            borderRadius: 16,
            backgroundColor: `${planInfo.color}12`,
            borderWidth: 1, borderColor: `${planInfo.color}44`,
            padding: 16, gap: 12,
          }}>
            <View className="flex-row items-center justify-between">
              <View>
                <Caption muted className="text-text-muted-d">Current plan</Caption>
                <Text style={{ fontSize: 18, fontWeight: '800', color: planInfo.color, marginTop: 2 }}>
                  {planInfo.name}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/paywall')}
                className="active:opacity-70"
                style={{
                  paddingHorizontal: 14, paddingVertical: 8,
                  borderRadius: 10, backgroundColor: planInfo.color,
                  shadowColor: planInfo.color, shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.4, shadowRadius: 8, elevation: 4,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                  {plan === 'premium' ? 'Manage' : 'Upgrade'}
                </Text>
              </Pressable>
            </View>
            {plan !== 'premium' && (
              <Caption muted className="text-text-muted-d">
                {plan === 'free'
                  ? 'Upgrade to Pro to unlock chords, link analysis and PDF export.'
                  : 'Upgrade to Premium for tablature, transposition and unlimited history.'}
              </Caption>
            )}
          </View>
        </Animated.View>

        {/* ── Appearance ──────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <SectionDivider label="Aparência" />
          <View style={{
            backgroundColor: `${c.surface}99`, borderRadius: 16,
            borderWidth: 1, borderColor: c.border, paddingHorizontal: 16,
          }}>
            <SettingRow
              icon={isDark ? 'moon' : 'sunny'}
              label={isDark ? 'Modo Escuro' : 'Modo Claro'}
              rightElement={
                <Switch
                  value={isDark}
                  onValueChange={toggle}
                  trackColor={{ false: c.muted, true: `${c.primary}66` }}
                  thumbColor={isDark ? c.primary : c.textDisabled}
                />
              }
            />
          </View>
        </Animated.View>

        {/* ── Dev Mode ────────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <SectionDivider label="⚠️ Dev Testing — Plan Switcher" />
          <View style={{
            backgroundColor: `${c.surface}80`, borderRadius: 16,
            borderWidth: 1, borderColor: 'rgba(245,166,35,0.3)',
            padding: 16, gap: 10,
          }}>
            <Caption style={{ color: c.warning, marginBottom: 4 }}>
              Switch between plans to test feature access. Remove before production.
            </Caption>
            <View className="flex-row gap-2">
              {(['free', 'pro', 'premium'] as Plan[]).map((p) => (
                <Pressable key={p} onPress={() => handleDevSwitchPlan(p)} className="active:opacity-70" style={{ flex: 1 }}>
                  <View style={{
                    height: 36, borderRadius: 10,
                    backgroundColor: plan === p ? `${PLANS[p].color}33` : `${c.surface}80`,
                    borderWidth: 1.5,
                    borderColor: plan === p ? PLANS[p].color : c.border,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: plan === p ? PLANS[p].color : c.textMuted }}>
                      {PLANS[p].name}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* ── Account ─────────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(180).duration(400)}>
          <SectionDivider label="Account" />
          <View style={{
            backgroundColor: `${c.surface}99`, borderRadius: 16,
            borderWidth: 1, borderColor: c.border, paddingHorizontal: 16,
          }}>
            {!isGuest && (
              <>
                <SettingRow
                  icon="person-circle-outline"
                  label="Edit Profile"
                  onPress={() => setShowEditProfile(true)}
                />
                <View style={{ height: 1, backgroundColor: `${c.border}66` }} />
                <SettingRow
                  icon="notifications-outline"
                  label="Notifications"
                  onPress={() => setShowNotifications(true)}
                />
                <View style={{ height: 1, backgroundColor: `${c.border}66` }} />
              </>
            )}
            <SettingRow
              icon="help-circle-outline"
              label="Help & Support"
              onPress={() => setShowHelp(true)}
            />
            <View style={{ height: 1, backgroundColor: `${c.border}66` }} />
            <SettingRow
              icon="shield-checkmark-outline"
              label="Privacy Policy"
              onPress={() => setShowPrivacy(true)}
            />
            <View style={{ height: 1, backgroundColor: `${c.border}66` }} />
            <SettingRow
              icon="log-out-outline"
              label={isGuest ? 'Sign In' : 'Sign Out'}
              onPress={isGuest ? () => router.push('/login') : handleSignOut}
              destructive
            />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(220).duration(400)}
          style={{ alignItems: 'center', marginTop: 24 }}
        >
          <Caption muted className="text-text-muted-d">
            HarmoniqAI v1.0.0 · Made with ♪
          </Caption>
        </Animated.View>
      </ScrollView>

      {/* ── Modals ─────────────────────────────────────────────────────── */}
      <EditProfileModal visible={showEditProfile} onClose={() => setShowEditProfile(false)} />
      <NotificationsModal visible={showNotifications} onClose={() => setShowNotifications(false)} />
      <HelpModal visible={showHelp} onClose={() => setShowHelp(false)} />
      <PrivacyModal visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </View>
  );
}
