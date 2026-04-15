// ─── Plan ─────────────────────────────────────────────────────────────────────

export type Plan = 'free' | 'pro' | 'premium';

export interface PlanInfo {
  id: Plan;
  name: string;
  tagline: string;
  price: string;
  priceNote: string;
  color: string;     // badge/highlight color
  recommended?: boolean;
  best?: boolean;
}

export const PLANS: Record<Plan, PlanInfo> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Explore the basics',
    price: 'R$ 0',
    priceNote: 'forever',
    color: '#8C84B8',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'For serious musicians',
    price: 'R$ 19,90',
    priceNote: 'per month',
    color: '#7763ED',
    recommended: true,
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    tagline: 'The full experience',
    price: 'R$ 39,90',
    priceNote: 'per month',
    color: '#00D4FF',
    best: true,
  },
};

// ─── Feature access ───────────────────────────────────────────────────────────

export interface PlanFeature {
  key: string;
  label: string;
  free: boolean | string;
  pro: boolean | string;
  premium: boolean | string;
}

export const PLAN_FEATURES: PlanFeature[] = [
  {
    key: 'voice_key',
    label: 'Voice key detection',
    free: '3/day',
    pro: 'Unlimited',
    premium: 'Unlimited',
  },
  {
    key: 'chord_sequence',
    label: 'Chord sequence',
    free: false,
    pro: true,
    premium: true,
  },
  {
    key: 'link_analysis',
    label: 'YouTube link analysis',
    free: false,
    pro: true,
    premium: true,
  },
  {
    key: 'export_pdf',
    label: 'Export to PDF',
    free: false,
    pro: true,
    premium: true,
  },
  {
    key: 'history',
    label: 'Analysis history',
    free: false,
    pro: '5 songs',
    premium: 'Unlimited',
  },
  {
    key: 'transposition',
    label: 'Auto transposition',
    free: false,
    pro: false,
    premium: true,
  },
  {
    key: 'tablature',
    label: 'Guitar tablature',
    free: false,
    pro: false,
    premium: true,
  },
  {
    key: 'notation',
    label: 'Sheet music notation',
    free: false,
    pro: false,
    premium: true,
  },
  {
    key: 'playlist',
    label: 'PDF playlists',
    free: false,
    pro: false,
    premium: true,
  },
  {
    key: 'sharing',
    label: 'Sharing & collaboration',
    free: false,
    pro: false,
    premium: true,
  },
];

// ─── Feature access helpers ───────────────────────────────────────────────────

export function planCanAnalyzeLink(plan: Plan): boolean {
  return plan !== 'free';
}

export function planCanExportPdf(plan: Plan): boolean {
  return plan !== 'free';
}

export function planCanTranspose(plan: Plan): boolean {
  return plan === 'premium';
}

export function planCanViewTablature(plan: Plan): boolean {
  return plan === 'premium';
}

export function planCanShare(plan: Plan): boolean {
  return plan === 'premium';
}

export function planCanViewPlaylist(plan: Plan): boolean {
  return plan === 'premium';
}

export function planHistoryLimit(plan: Plan): number {
  if (plan === 'free') return 0;
  if (plan === 'pro') return 5;
  return -1; // unlimited
}

export function planDailyVoiceLimit(plan: Plan): number {
  if (plan === 'free') return 3;
  return -1; // unlimited
}

export function planCanViewChords(plan: Plan): boolean {
  return plan !== 'free';
}
