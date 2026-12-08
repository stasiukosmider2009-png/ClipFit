export type AudioBitrateOption = 0 | 64 | 96 | 128;

export interface BitrateCalculationInput {
  targetSizeMB: number;
  durationSeconds: number;
  audioBitrateKbps: AudioBitrateOption;
  sourceSizeBytes?: number;
  safetyMarginRatio?: number; // Default 0.09 (9% safety buffer so output stays strictly under limit)
  highQualityMode?: boolean;
}

export interface BitrateCalculationResult {
  effectiveTargetMB: number;
  totalBitrateKbps: number;
  videoBitrateKbps: number;
  audioBitrateKbps: number;
  maxVideoBitrateKbps: number;
  bufSizeKbps: number;
  recommendedScaleHeight: number | null; // null = keep original resolution
  qualityRating: 'excellent' | 'good' | 'compact' | 'extreme';
  warning: string | null;
}

const MIN_VIDEO_BITRATE_KBPS = 85;

/**
 * Calculates optimal target video & audio bitrates in kbps to guarantee the output MP4
 * stays below targetSizeMB (accounting for container overhead & VBR spikes via safetyMarginRatio).
 */
export function calculateTargetBitrate({
  targetSizeMB,
  durationSeconds,
  audioBitrateKbps,
  sourceSizeBytes,
  safetyMarginRatio = 0.09,
  highQualityMode = false,
}: BitrateCalculationInput): BitrateCalculationResult {
  const safeDuration = Math.max(durationSeconds, 0.5);
  const clampedMargin = Math.min(Math.max(safetyMarginRatio, 0.05), 0.2);

  // Convert MB (binary MiB = 1024 * 1024 bytes, which Discord/Slack/OS check) into kilobits
  const effectiveTargetMB = Math.max(targetSizeMB * (1 - clampedMargin), 0.25);
  const targetBits = effectiveTargetMB * 1024 * 1024 * 8;
  let totalBitrateKbps = Math.floor(targetBits / safeDuration / 1000);

  // Prevent inflating output file size above the original source bitrate
  if (sourceSizeBytes && sourceSizeBytes > 0) {
    const sourceTotalKbps = Math.floor((sourceSizeBytes * 8) / safeDuration / 1000);
    if (sourceTotalKbps > 150) {
      totalBitrateKbps = Math.min(totalBitrateKbps, Math.floor(sourceTotalKbps * 0.95));
    }
  }

  let effectiveAudioKbps: number = audioBitrateKbps;

  // Automatically step down audio bitrate if the clip is very long relative to a tiny MB budget
  if (effectiveAudioKbps > 0 && totalBitrateKbps - effectiveAudioKbps < MIN_VIDEO_BITRATE_KBPS) {
    if (totalBitrateKbps - 64 >= MIN_VIDEO_BITRATE_KBPS) {
      effectiveAudioKbps = 64;
    } else if (totalBitrateKbps - 48 >= MIN_VIDEO_BITRATE_KBPS) {
      effectiveAudioKbps = 48;
    } else {
      effectiveAudioKbps = 32;
    }
  }

  const rawVideoBitrate = totalBitrateKbps - effectiveAudioKbps;
  const videoBitrateKbps = Math.max(MIN_VIDEO_BITRATE_KBPS, rawVideoBitrate);

  // Tighter VBV maxrate/bufsize constraints keep final file strictly below the size ceiling
  const maxVideoBitrateKbps = Math.floor(videoBitrateKbps * (highQualityMode ? 1.08 : 1.05));
  const bufSizeKbps = Math.floor(videoBitrateKbps * (highQualityMode ? 2.0 : 1.5));

  // Recommend resolution downscaling when video bitrate is tight so blocks/artifacts stay minimal
  let recommendedScaleHeight: number | null = highQualityMode ? 1080 : 720;
  if (videoBitrateKbps < 320) {
    recommendedScaleHeight = 360;
  } else if (videoBitrateKbps < 750) {
    recommendedScaleHeight = 480;
  } else if (videoBitrateKbps < 1800) {
    recommendedScaleHeight = 720;
  } else if (!highQualityMode) {
    recommendedScaleHeight = 720;
  } else {
    recommendedScaleHeight = 1080;
  }

  let qualityRating: BitrateCalculationResult['qualityRating'] = 'excellent';
  if (videoBitrateKbps < 250) {
    qualityRating = 'extreme';
  } else if (videoBitrateKbps < 700) {
    qualityRating = 'compact';
  } else if (videoBitrateKbps < 1600) {
    qualityRating = 'good';
  }

  let warning: string | null = null;
  if (rawVideoBitrate < MIN_VIDEO_BITRATE_KBPS) {
    warning =
      'Clip duration is very long for this size limit. Trim the clip or pick a higher MB target to avoid exceeding the limit.';
  } else if (qualityRating === 'extreme') {
    warning =
      'High compression ratio required. ClipFit will automatically scale down resolution to preserve clarity.';
  }

  return {
    effectiveTargetMB: Number(effectiveTargetMB.toFixed(2)),
    totalBitrateKbps,
    videoBitrateKbps,
    audioBitrateKbps: effectiveAudioKbps,
    maxVideoBitrateKbps,
    bufSizeKbps,
    recommendedScaleHeight,
    qualityRating,
    warning,
  };
}
