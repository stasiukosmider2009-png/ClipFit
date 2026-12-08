export type PlanTier = 'free' | 'pro';

export interface SizePreset {
  id: string;
  label: string;
  sublabel: string;
  targetMB: number | null; // null = custom MB input
  proOnly?: boolean;
}

export interface PlanLimits {
  tier: PlanTier;
  displayName: string;
  maxInputSizeMB: number;
  maxBatchFiles: number;
  allowCustomTargetMB: boolean;
  allowHighQualityMode: boolean;
  maxResolutionHeight: number;
  presets: SizePreset[];
}

export const SIZE_PRESETS: SizePreset[] = [
  {
    id: 'discord-10',
    label: '10 MB',
    sublabel: 'Discord',
    targetMB: 10,
  },
  {
    id: 'small-25',
    label: '25 MB',
    sublabel: 'Email / Small clip',
    targetMB: 25,
  },
  {
    id: 'mail-50',
    label: '50 MB',
    sublabel: 'Chat / Slack',
    targetMB: 50,
  },
  {
    id: 'hd-100',
    label: '100 MB',
    sublabel: 'Large upload',
    targetMB: 100,
    proOnly: true,
  },
  {
    id: 'custom',
    label: 'Custom MB',
    sublabel: 'Exact limit',
    targetMB: null,
    proOnly: true,
  },
];

export const PLAN_CONFIGS: Record<PlanTier, PlanLimits> = {
  free: {
    tier: 'free',
    displayName: 'Free',
    maxInputSizeMB: 250,
    maxBatchFiles: 1,
    allowCustomTargetMB: false,
    allowHighQualityMode: false,
    maxResolutionHeight: 720,
    presets: SIZE_PRESETS,
  },
  pro: {
    tier: 'pro',
    displayName: 'Pro',
    maxInputSizeMB: 2048,
    maxBatchFiles: 20,
    allowCustomTargetMB: true,
    allowHighQualityMode: true,
    maxResolutionHeight: 1080,
    presets: SIZE_PRESETS,
  },
};

export const BILLING_CONFIG = {
  provider: 'lemon_squeezy' as 'stripe' | 'lemon_squeezy',
  monthlyPriceUSD: 4.99,
  lifetimePriceUSD: 29.99,
  checkoutUrl: '#pro-checkout',
};

export function getPlanLimits(tier: PlanTier): PlanLimits {
  return PLAN_CONFIGS[tier];
}
