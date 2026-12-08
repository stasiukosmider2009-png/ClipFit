import React from 'react';
import { Lock, Scissors, Volume2, VolumeX } from 'lucide-react';
import { PlanLimits, SIZE_PRESETS } from '../config/planLimits';
import { TargetFpsOption } from '../services/ffmpegService';
import {
  AudioBitrateOption,
  BitrateCalculationResult,
} from '../utils/bitrateCalculator';
import { formatDuration } from '../utils/videoMetadata';

interface CompressionControlsProps {
  planLimits: PlanLimits;
  selectedPresetId: string;
  onSelectPreset: (presetId: string, targetMB: number | null) => void;
  customTargetMB: number;
  onChangeCustomTargetMB: (mb: number) => void;
  audioBitrate: AudioBitrateOption;
  onChangeAudioBitrate: (kbps: AudioBitrateOption) => void;
  trimEnabled: boolean;
  onToggleTrim: (enabled: boolean) => void;
  trimStart: number;
  trimEnd: number;
  maxDuration: number;
  onChangeTrimRange: (start: number, end: number) => void;
  effectiveResolutionLabel: string;
  targetFps: TargetFpsOption;
  calculation: BitrateCalculationResult;
  onOpenProModal: () => void;
  disabled?: boolean;
}

const AUDIO_OPTIONS: { label: string; value: AudioBitrateOption }[] = [
  { label: 'Mute', value: 0 },
  { label: '64k', value: 64 },
  { label: '96k', value: 96 },
  { label: '128k', value: 128 },
];

export const CompressionControls: React.FC<CompressionControlsProps> = ({
  planLimits,
  selectedPresetId,
  onSelectPreset,
  customTargetMB,
  onChangeCustomTargetMB,
  audioBitrate,
  onChangeAudioBitrate,
  trimEnabled,
  onToggleTrim,
  trimStart,
  trimEnd,
  maxDuration,
  onChangeTrimRange,
  effectiveResolutionLabel,
  targetFps,
  calculation,
  onOpenProModal,
  disabled = false,
}) => {
  const effectiveDuration = trimEnabled
    ? Math.max(0.5, trimEnd - trimStart)
    : maxDuration;

  const safeMax = Math.max(maxDuration, 1);
  const trimLeftPct = Math.min(95, Math.max(0, (trimStart / safeMax) * 100));
  const trimWidthPct = Math.min(
    100 - trimLeftPct,
    Math.max(4, ((trimEnd - trimStart) / safeMax) * 100)
  );

  return (
    <div className="surface-panel rounded-xl divide-y divide-[#262a34] overflow-hidden">
      {/* 1. Target Size Tiles */}
      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#a3acc0]">
            Target Size Limit
          </span>
          <span className="text-xs text-[#8a92a4] tabular-nums">
            Safe ceiling: <strong className="text-[#dce2ee]">{calculation.effectiveTargetMB} MB</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {SIZE_PRESETS.map((preset) => {
            const isLocked = Boolean(preset.proOnly && planLimits.tier === 'free');
            const isActive = selectedPresetId === preset.id;

            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (isLocked) {
                    onOpenProModal();
                    return;
                  }
                  onSelectPreset(preset.id, preset.targetMB);
                }}
                className={`text-left rounded-lg px-3 py-2.5 cursor-pointer ${
                  isActive ? 'tile-bevel-active text-white' : 'tile-bevel text-[#dce2ee]'
                } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[13px] font-bold tabular-nums whitespace-nowrap">
                    {preset.label}
                  </span>
                  {preset.proOnly && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-black/25 text-white'
                          : isLocked
                          ? 'surface-inset text-[#f59e0b]'
                          : 'badge-pro-bevel'
                      }`}
                    >
                      {isLocked && <Lock className="w-2.5 h-2.5" />}
                      PRO
                    </span>
                  )}
                </div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    isActive ? 'text-white/90' : 'text-[#8a92a4]'
                  }`}
                >
                  {preset.sublabel}
                </div>
              </button>
            );
          })}
        </div>

        {selectedPresetId === 'custom' && planLimits.allowCustomTargetMB && (
          <div className="surface-inset rounded-lg p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="custom-mb-input" className="text-xs font-semibold text-[#dce2ee]">
                Exact Custom Size Target
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="custom-mb-input"
                  type="number"
                  min={1}
                  max={1000}
                  step={0.5}
                  disabled={disabled}
                  value={customTargetMB}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val)) {
                      onChangeCustomTargetMB(Math.max(1, Math.min(1000, val)));
                    }
                  }}
                  className="w-24 px-2.5 py-1.5 rounded-md bg-[#161920] border border-[#2f3543] text-xs font-bold text-white tabular-nums focus:outline-none focus:border-[#3b82f6]"
                />
                <span className="text-xs font-semibold text-[#8a92a4]">MB</span>
              </div>
            </div>

            {/* Tactile Quick Slider (1 MB – 200 MB range for rapid dialing) */}
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-[#7c8496] tabular-nums">1 MB</span>
              <input
                type="range"
                min={1}
                max={200}
                step={1}
                disabled={disabled}
                value={Math.min(200, customTargetMB)}
                onChange={(e) => onChangeCustomTargetMB(Number(e.target.value))}
                className="flex-1 accent-[#3b82f6] cursor-pointer"
              />
              <span className="text-[10px] text-[#7c8496] tabular-nums">200+ MB</span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Trim & Audio Controls */}
      <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Trim Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dce2ee]">
              <Scissors className="w-3.5 h-3.5 text-[#8a92a4]" />
              Trim Range
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onToggleTrim(!trimEnabled)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                trimEnabled
                  ? 'tile-bevel-active text-white'
                  : 'btn-bevel text-[#9aa2b4] hover:text-white'
              }`}
            >
              {trimEnabled ? 'Trim Active' : 'Full Clip'}
            </button>
          </div>

          <div className="surface-inset rounded-md h-3 p-0.5 relative overflow-hidden">
            <div
              className={`h-full rounded-[3px] transition-all ${
                trimEnabled
                  ? 'bg-gradient-to-b from-[#4b8df8] to-[#2563eb]'
                  : 'bg-[#2a303d]'
              }`}
              style={{
                marginLeft: trimEnabled ? `${trimLeftPct}%` : '0%',
                width: trimEnabled ? `${trimWidthPct}%` : '100%',
              }}
            />
          </div>

          {trimEnabled ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="trim-start"
                  className="block text-[11px] text-[#8a92a4] mb-1 tabular-nums"
                >
                  From • {formatDuration(trimStart)}
                </label>
                <input
                  id="trim-start"
                  type="number"
                  min={0}
                  max={Math.max(0, trimEnd - 0.5)}
                  step={0.5}
                  disabled={disabled}
                  value={Number(trimStart.toFixed(1))}
                  onChange={(e) => {
                    const nextStart = Math.max(
                      0,
                      Math.min(Number(e.target.value) || 0, trimEnd - 0.5)
                    );
                    onChangeTrimRange(nextStart, trimEnd);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-md surface-inset text-xs font-semibold text-white tabular-nums focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
              <div>
                <label
                  htmlFor="trim-end"
                  className="block text-[11px] text-[#8a92a4] mb-1 tabular-nums"
                >
                  To • {formatDuration(trimEnd)}
                </label>
                <input
                  id="trim-end"
                  type="number"
                  min={Math.min(maxDuration, trimStart + 0.5)}
                  max={Number(maxDuration.toFixed(1))}
                  step={0.5}
                  disabled={disabled}
                  value={Number(trimEnd.toFixed(1))}
                  onChange={(e) => {
                    const raw = Number(e.target.value) || maxDuration;
                    const nextEnd = Math.min(maxDuration, Math.max(trimStart + 0.5, raw));
                    onChangeTrimRange(trimStart, nextEnd);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-md surface-inset text-xs font-semibold text-white tabular-nums focus:outline-none focus:border-[#3b82f6]"
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#8a92a4] tabular-nums">
              0:00 – {formatDuration(maxDuration)} ({maxDuration.toFixed(1)}s selected)
            </div>
          )}
        </div>

        {/* Audio Segmented Well */}
        <div className="space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dce2ee]">
                {audioBitrate === 0 ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#8a92a4]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#8a92a4]" />
                )}
                Audio Track
              </span>
              <span className="text-[11px] text-[#8a92a4] tabular-nums">
                {audioBitrate === 0 ? 'Muted (100% bits to video)' : `${audioBitrate} kbps AAC`}
              </span>
            </div>

            <div className="surface-inset rounded-lg p-1 grid grid-cols-4 gap-1">
              {AUDIO_OPTIONS.map((opt) => {
                const active = audioBitrate === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChangeAudioBitrate(opt.value)}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold tabular-nums cursor-pointer transition-all ${
                      active
                        ? 'btn-bevel text-white'
                        : 'text-[#8a92a4] hover:text-white'
                    } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#7c8496]">
            Muting audio frees extra bitrate budget for sharper video frames on tight MB targets.
          </p>
        </div>
      </div>

      {/* 3. Inset Technical Telemetry Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#111318] grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="surface-inset rounded-md px-2.5 py-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-[#7c8496]">
            Video Bitrate
          </span>
          <strong className="text-white font-semibold">
            {calculation.videoBitrateKbps.toLocaleString()} kbps
          </strong>
        </div>
        <div className="surface-inset rounded-md px-2.5 py-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-[#7c8496]">
            Audio
          </span>
          <strong className="text-white font-semibold">
            {calculation.audioBitrateKbps === 0
              ? 'Muted'
              : `${calculation.audioBitrateKbps} kbps`}
          </strong>
        </div>
        <div className="surface-inset rounded-md px-2.5 py-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-[#7c8496]">
            Output Length
          </span>
          <strong className="text-white font-semibold">
            {formatDuration(effectiveDuration)}
          </strong>
        </div>
        <div className="surface-inset rounded-md px-2.5 py-1.5">
          <span className="block text-[10px] uppercase tracking-wider text-[#7c8496]">
            Output Format
          </span>
          <strong className="text-white font-semibold">
            {effectiveResolutionLabel} • {targetFps === 'source' ? 'Src FPS' : `${targetFps}fps`}
          </strong>
        </div>

        {calculation.warning && (
          <p className="col-span-2 sm:col-span-4 text-[11px] text-[#e0c890] pt-1">
            {calculation.warning}
          </p>
        )}
      </div>
    </div>
  );
};
