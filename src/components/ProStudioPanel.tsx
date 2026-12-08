import React from 'react';
import { Crown, Cpu, Film, Gauge, Lock, Tag } from 'lucide-react';
import { PlanTier } from '../config/planLimits';
import {
  EncoderSpeedPreset,
  ResolutionCapOption,
  TargetFpsOption,
} from '../services/ffmpegService';

interface ProStudioPanelProps {
  planTier: PlanTier;
  resolutionCap: ResolutionCapOption;
  onChangeResolutionCap: (val: ResolutionCapOption) => void;
  targetFps: TargetFpsOption;
  onChangeTargetFps: (val: TargetFpsOption) => void;
  encoderPreset: EncoderSpeedPreset;
  onChangeEncoderPreset: (val: EncoderSpeedPreset) => void;
  outputSuffix: string;
  onChangeOutputSuffix: (val: string) => void;
  safetyMarginPct: number;
  onChangeSafetyMarginPct: (pct: number) => void;
  onOpenProModal: () => void;
  disabled?: boolean;
}

const RES_OPTIONS: { label: string; value: ResolutionCapOption }[] = [
  { label: 'Auto', value: 'auto' },
  { label: '480p', value: 480 },
  { label: '720p', value: 720 },
  { label: '1080p', value: 1080 },
  { label: 'Source', value: 'source' },
];

const FPS_OPTIONS: { label: string; value: TargetFpsOption }[] = [
  { label: 'Source', value: 'source' },
  { label: '60 FPS', value: 60 },
  { label: '30 FPS', value: 30 },
  { label: '24 FPS', value: 24 },
];

const ENCODER_OPTIONS: { label: string; sub: string; value: EncoderSpeedPreset }[] = [
  { label: 'Fastest', sub: 'Ultrafast H.264', value: 'ultrafast' },
  { label: 'Balanced', sub: 'Better motion', value: 'veryfast' },
  { label: 'Max Detail', sub: 'High precision', value: 'medium' },
];

export const ProStudioPanel: React.FC<ProStudioPanelProps> = ({
  planTier,
  resolutionCap,
  onChangeResolutionCap,
  targetFps,
  onChangeTargetFps,
  encoderPreset,
  onChangeEncoderPreset,
  outputSuffix,
  onChangeOutputSuffix,
  safetyMarginPct,
  onChangeSafetyMarginPct,
  onOpenProModal,
  disabled = false,
}) => {
  const isPro = planTier === 'pro';

  if (!isPro) {
    return (
      <div
        onClick={onOpenProModal}
        className="surface-panel rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:border-[#4b3f28] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg btn-bevel flex items-center justify-center text-[#f59e0b] shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">Pro Mastering Studio</span>
              <span className="badge-pro-bevel px-1.5 py-0.5 rounded text-[9px] font-bold uppercase">
                Pro
              </span>
            </div>
            <p className="text-[11px] text-[#8a92a4] mt-0.5">
              1080p / Source resolution, 60/30 FPS limiter, H.264 encoder tuning, custom MB slider &amp; 20-file batch queue
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenProModal();
          }}
          className="btn-bevel px-3 py-1.5 rounded-lg text-xs font-semibold text-[#fbbf24] shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Unlock Studio Controls
        </button>
      </div>
    );
  }

  return (
    <div className="panel-pro-studio rounded-xl divide-y divide-[#2d2923] overflow-hidden">
      {/* Studio Header Bar */}
      <div className="px-4 sm:px-5 py-3 bg-gradient-to-r from-[#241f18] via-[#1b1c22] to-[#17191f] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="badge-pro-bevel inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
            <Crown className="w-3 h-3" />
            Pro Studio Rack
          </span>
          <span className="text-xs font-semibold text-[#e6e9f0]">
            Mastering &amp; Encoder Parameters
          </span>
        </div>
        <span className="text-[11px] text-[#c7a66b] tabular-nums font-medium">
          2 GB Input • 20-Clip Batch • Full H.264 Control
        </span>
      </div>

      {/* Row 1: Resolution Ceiling & Frame Rate Cap */}
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dce2ee]">
              <Film className="w-3.5 h-3.5 text-[#f59e0b]" />
              Resolution Ceiling
            </span>
            <span className="text-[11px] text-[#8a92a4]">
              {resolutionCap === 'auto'
                ? 'Smart bitrate fit'
                : resolutionCap === 'source'
                ? 'No downscaling'
                : `Max ${resolutionCap}p`}
            </span>
          </div>

          <div className="surface-inset rounded-lg p-1 grid grid-cols-5 gap-1">
            {RES_OPTIONS.map((opt) => {
              const active = resolutionCap === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeResolutionCap(opt.value)}
                  className={`py-1.5 px-1 rounded-md text-[11px] font-semibold tabular-nums cursor-pointer transition-all ${
                    active ? 'btn-bevel text-white' : 'text-[#8a92a4] hover:text-white'
                  } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dce2ee]">
              <Gauge className="w-3.5 h-3.5 text-[#f59e0b]" />
              Frame Rate (FPS)
            </span>
            <span className="text-[11px] text-[#8a92a4]">
              {targetFps === 'source' ? 'Keep original FPS' : `Cap at ${targetFps} fps`}
            </span>
          </div>

          <div className="surface-inset rounded-lg p-1 grid grid-cols-4 gap-1">
            {FPS_OPTIONS.map((opt) => {
              const active = targetFps === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeTargetFps(opt.value)}
                  className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold tabular-nums cursor-pointer transition-all ${
                    active ? 'btn-bevel text-white' : 'text-[#8a92a4] hover:text-white'
                  } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Encoder Quality Preset + Safety Headroom & Filename Suffix */}
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dce2ee]">
              <Cpu className="w-3.5 h-3.5 text-[#f59e0b]" />
              H.264 Encoder Profile
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {ENCODER_OPTIONS.map((opt) => {
              const active = encoderPreset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeEncoderPreset(opt.value)}
                  className={`text-left rounded-lg px-2.5 py-2 cursor-pointer ${
                    active ? 'tile-bevel-active text-white' : 'tile-bevel text-[#dce2ee]'
                  } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 truncate ${
                      active ? 'text-white/85' : 'text-[#8a92a4]'
                    }`}
                  >
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="safety-headroom"
              className="flex items-center justify-between text-xs font-semibold text-[#dce2ee] tabular-nums"
            >
              <span>Size Headroom</span>
              <span className="text-[#f59e0b]">{safetyMarginPct}%</span>
            </label>
            <div className="surface-inset rounded-lg px-2.5 py-2 flex items-center">
              <input
                id="safety-headroom"
                type="range"
                min={5}
                max={15}
                step={1}
                disabled={disabled}
                value={safetyMarginPct}
                onChange={(e) => onChangeSafetyMarginPct(Number(e.target.value))}
                className="w-full accent-[#f59e0b] cursor-pointer"
              />
            </div>
            <p className="text-[10px] text-[#8a92a4]">Buffer below hard MB cap</p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filename-suffix"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#dce2ee]"
            >
              <Tag className="w-3 h-3 text-[#f59e0b]" />
              Export Suffix
            </label>
            <input
              id="filename-suffix"
              type="text"
              maxLength={20}
              disabled={disabled}
              value={outputSuffix}
              onChange={(e) => onChangeOutputSuffix(e.target.value)}
              placeholder="-clipfit"
              className="w-full px-2.5 py-1.5 rounded-lg surface-inset text-xs font-semibold text-white focus:outline-none focus:border-[#f59e0b]"
            />
            <p className="text-[10px] text-[#8a92a4] truncate">
              video{outputSuffix || '-clipfit'}.mp4
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
