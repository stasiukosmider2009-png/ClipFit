import React, { useState } from 'react';
import { Check, Crown, Minus, X } from 'lucide-react';
import { BILLING_CONFIG, PlanTier } from '../config/planLimits';

interface ProModalProps {
  isOpen: boolean;
  onClose: () => void;
  planTier: PlanTier;
  onActivateProDemo: () => void;
}

const COMPARISON_ROWS = [
  { feature: 'Max input video size', free: '250 MB', pro: '2 GB (2048 MB)' },
  { feature: 'Batch queue', free: '1 clip at a time', pro: 'Up to 20 clips + Download All' },
  { feature: 'Target size limits', free: '10 / 25 / 50 MB', pro: 'Custom 1–1000 MB slider + 100 MB' },
  { feature: 'Max output resolution', free: '720p cap', pro: '1080p HD or Original Source' },
  { feature: 'Frame rate (FPS) limiter', free: null, pro: 'Source / 60 / 30 / 24 FPS' },
  { feature: 'H.264 encoder & headroom tuning', free: null, pro: 'Fast / Balanced / Max Detail' },
  { feature: 'Custom export filename suffix', free: null, pro: 'Custom suffix (e.g. -discord)' },
];

export const ProModal: React.FC<ProModalProps> = ({
  isOpen,
  onClose,
  planTier,
  onActivateProDemo,
}) => {
  const [billingCycle, setBillingCycle] = useState<'lifetime' | 'monthly'>('lifetime');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="panel-pro-studio relative w-full max-w-xl rounded-xl overflow-hidden">
        {/* Top Studio Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#262017] via-[#1c1d24] to-[#17191f] border-b border-[#312b22] flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge-pro-bevel inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                <Crown className="w-3 h-3" />
                ClipFit Pro Studio
              </span>
              <span className="text-[11px] text-[#c7a66b] font-medium">
                100% Local Browser License
              </span>
            </div>
            <h3 className="text-lg font-bold text-white mt-1.5">
              Full mastering control &amp; batch compression
            </h3>
            <p className="text-xs text-[#9aa2b4] mt-0.5">
              Built for high-bitrate OBS recordings, 4K captures, and multi-clip workflows.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn-bevel p-1.5 rounded-md text-[#9aa2b4] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Free vs Pro Comparison Table inside Inset Well */}
          <div className="surface-inset rounded-lg overflow-hidden">
            <div className="grid grid-cols-12 px-3.5 py-2 bg-[#14171d] border-b border-[#232730] text-[10px] font-bold uppercase tracking-wider text-[#8a92a4]">
              <div className="col-span-5">Capability</div>
              <div className="col-span-3">Free</div>
              <div className="col-span-4 text-[#fbbf24]">Pro Studio</div>
            </div>

            <div className="divide-y divide-[#1d2028] text-xs">
              {COMPARISON_ROWS.map((row) => (
                <div
                  key={row.feature}
                  className="grid grid-cols-12 items-center px-3.5 py-2.5 gap-2"
                >
                  <div className="col-span-5 text-[#dce2ee] font-medium">{row.feature}</div>
                  <div className="col-span-3 text-[#8a92a4] tabular-nums">
                    {row.free ? row.free : <Minus className="w-3.5 h-3.5 text-[#4b5262]" />}
                  </div>
                  <div className="col-span-4 text-white font-semibold tabular-nums flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
                    <span>{row.pro}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Billing Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setBillingCycle('lifetime')}
              className={`text-left rounded-lg p-3 cursor-pointer ${
                billingCycle === 'lifetime'
                  ? 'tile-bevel border-[#f59e0b] text-white'
                  : 'surface-inset text-[#9aa2b4]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Lifetime License</span>
                <span className="badge-pro-bevel px-1.5 py-0.5 rounded text-[9px] font-bold">
                  ONE-TIME
                </span>
              </div>
              <div className="text-lg font-bold text-white tabular-nums mt-1">
                ${BILLING_CONFIG.lifetimePriceUSD}{' '}
                <span className="text-[11px] font-normal text-[#8a92a4]">pay once</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`text-left rounded-lg p-3 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'tile-bevel border-[#f59e0b] text-white'
                  : 'surface-inset text-[#9aa2b4]'
              }`}
            >
              <div className="text-xs font-bold text-white">Monthly Plan</div>
              <div className="text-lg font-bold text-white tabular-nums mt-1">
                ${BILLING_CONFIG.monthlyPriceUSD}{' '}
                <span className="text-[11px] font-normal text-[#8a92a4]">/ month</span>
              </div>
            </button>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            {planTier === 'pro' ? (
              <button
                type="button"
                onClick={onClose}
                className="badge-pro-bevel w-full py-2.5 px-4 rounded-lg text-xs font-bold cursor-pointer"
              >
                Pro Studio is Active
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onActivateProDemo();
                    onClose();
                  }}
                  className="badge-pro-bevel flex-1 py-2.5 px-4 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Activate Pro Studio Preview (
                  {billingCycle === 'lifetime'
                    ? `$${BILLING_CONFIG.lifetimePriceUSD} Lifetime`
                    : `$${BILLING_CONFIG.monthlyPriceUSD}/mo`}
                  )
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-bevel py-2.5 px-4 rounded-lg text-xs font-semibold text-[#c9d1e0] cursor-pointer"
                >
                  Keep Free
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
