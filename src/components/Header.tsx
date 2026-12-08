import React from 'react';
import { Crown, HardDrive } from 'lucide-react';
import { PlanTier } from '../config/planLimits';

interface HeaderProps {
  planTier: PlanTier;
  onTogglePlan: (tier: PlanTier) => void;
  onOpenProModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  planTier,
  onTogglePlan,
  onOpenProModal,
}) => {
  return (
    <header className="border-b border-[#252932] bg-gradient-to-b from-[#1a1d24] to-[#14171c] shadow-[0_2px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.05)] sticky top-0 z-30">
      <div className="max-w-3xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg p-0.5 bg-gradient-to-b from-[#343a48] to-[#1e222b] shadow-[0_2px_5px_rgba(0,0,0,0.5)] shrink-0">
            <img
              src="/logo.jpg"
              alt="ClipFit logo"
              className="w-full h-full rounded-[6px] object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold tracking-tight text-white">
                ClipFit
              </span>
              {planTier === 'pro' ? (
                <span className="badge-pro-bevel inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase">
                  <Crown className="w-2.5 h-2.5" />
                  Pro Studio
                </span>
              ) : (
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium text-[#9aa2b4] surface-inset">
                  <HardDrive className="w-3 h-3 text-[#3b82f6]" />
                  Local WASM
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#8a92a4] hidden sm:block truncate">
              Fit any clip to any size limit in seconds
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {planTier === 'free' && (
            <button
              type="button"
              onClick={onOpenProModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold btn-bevel text-[#f59e0b] hover:text-[#fbbf24] cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              Compare Pro
            </button>
          )}

          {/* Tactile Segmented Switcher */}
          <div
            className="flex items-center surface-inset rounded-lg p-1"
            role="group"
            aria-label="Plan switcher"
          >
            <button
              type="button"
              onClick={() => onTogglePlan('free')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                planTier === 'free'
                  ? 'btn-bevel text-white'
                  : 'text-[#8a92a4] hover:text-white'
              }`}
            >
              Free
            </button>
            <button
              type="button"
              onClick={() => onTogglePlan('pro')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                planTier === 'pro'
                  ? 'badge-pro-bevel'
                  : 'text-[#d97706] hover:text-[#fbbf24]'
              }`}
            >
              <Crown className="w-3 h-3" />
              Pro
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
