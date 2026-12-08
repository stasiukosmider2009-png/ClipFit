import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { BatchQueueList, VideoQueueItem } from './components/BatchQueueList';
import { CompressionControls } from './components/CompressionControls';
import { DropZone } from './components/DropZone';
import { Header } from './components/Header';
import { ProModal } from './components/ProModal';
import { ProStudioPanel } from './components/ProStudioPanel';
import { ResultPreview } from './components/ResultPreview';
import { SharedArrayBufferBanner } from './components/SharedArrayBufferBanner';
import { PlanTier, SIZE_PRESETS, getPlanLimits } from './config/planLimits';
import {
  EncoderSpeedPreset,
  EngineStatus,
  ResolutionCapOption,
  TargetFpsOption,
  ffmpegEngine,
} from './services/ffmpegService';
import {
  AudioBitrateOption,
  calculateTargetBitrate,
} from './utils/bitrateCalculator';
import { detectEnvironmentCapabilities } from './utils/environment';
import {
  formatDuration,
  formatFileSizeMB,
  readVideoMetadata,
} from './utils/videoMetadata';

export const App: React.FC = () => {
  const capabilities = useMemo(() => detectEnvironmentCapabilities(), []);

  // Freemium user plan tier
  const [planTier, setPlanTier] = useState<PlanTier>('free');
  const planLimits = useMemo(() => getPlanLimits(planTier), [planTier]);
  const [isProModalOpen, setIsProModalOpen] = useState(false);

  // Lazy FFmpeg engine status
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle');
  const [engineMessage, setEngineMessage] = useState<string>('Idle');

  // Video queue & active selection
  const [queue, setQueue] = useState<VideoQueueItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [uiError, setUiError] = useState<string | null>(null);

  // Standard Compression parameters
  const [selectedPresetId, setSelectedPresetId] = useState<string>('discord-10');
  const [customTargetMB, setCustomTargetMB] = useState<number>(15);
  const [audioBitrate, setAudioBitrate] = useState<AudioBitrateOption>(96);
  const [trimEnabled, setTrimEnabled] = useState<boolean>(false);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(10);

  // Pro Studio Mastering parameters
  const [resolutionCap, setResolutionCap] = useState<ResolutionCapOption>('auto');
  const [targetFps, setTargetFps] = useState<TargetFpsOption>('source');
  const [encoderPreset, setEncoderPreset] = useState<EncoderSpeedPreset>('veryfast');
  const [outputSuffix, setOutputSuffix] = useState<string>('-clipfit');
  const [safetyMarginPct, setSafetyMarginPct] = useState<number>(9);

  // Active processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const cancelRequestedRef = useRef<boolean>(false);

  const activeItem = useMemo(
    () => queue.find((item) => item.id === activeId) ?? queue[0] ?? null,
    [queue, activeId]
  );

  // Lazily load @ffmpeg/ffmpeg shortly after page load
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (ffmpegEngine.getStatus() === 'idle') {
        ffmpegEngine
          .ensureLoaded((status, msg) => {
            setEngineStatus(status);
            if (msg) setEngineMessage(msg);
          })
          .catch(() => undefined);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, []);

  const handleTogglePlan = (nextTier: PlanTier) => {
    setPlanTier(nextTier);
    setUiError(null);
    if (nextTier === 'free') {
      setResolutionCap('auto');
      setTargetFps('source');
      setEncoderPreset('ultrafast');
      setSafetyMarginPct(9);
      const currentPreset = SIZE_PRESETS.find((p) => p.id === selectedPresetId);
      if (currentPreset?.proOnly) {
        setSelectedPresetId('discord-10');
      }
      if (queue.length > 1) {
        const first = queue[0];
        queue.slice(1).forEach((item) => {
          URL.revokeObjectURL(item.metadata.objectUrl);
          if (item.result) URL.revokeObjectURL(item.result.url);
        });
        setQueue([first]);
        setActiveId(first.id);
      }
    } else {
      setEncoderPreset('veryfast');
    }
  };

  const activeTargetMB = useMemo(() => {
    const preset = SIZE_PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset || preset.targetMB === null) {
      return customTargetMB;
    }
    return preset.targetMB;
  }, [selectedPresetId, customTargetMB]);

  const effectiveDuration = useMemo(() => {
    if (!activeItem) return 30;
    if (trimEnabled) {
      return Math.max(0.5, trimEnd - trimStart);
    }
    return activeItem.metadata.durationSeconds;
  }, [activeItem, trimEnabled, trimStart, trimEnd]);

  const effectiveMarginRatio = planTier === 'pro' ? safetyMarginPct / 100 : 0.09;

  const bitrateBlueprint = useMemo(
    () =>
      calculateTargetBitrate({
        targetSizeMB: activeTargetMB,
        durationSeconds: effectiveDuration,
        audioBitrateKbps: audioBitrate,
        sourceSizeBytes: activeItem?.metadata.sizeBytes,
        safetyMarginRatio: effectiveMarginRatio,
        highQualityMode: planTier === 'pro',
      }),
    [
      activeTargetMB,
      effectiveDuration,
      audioBitrate,
      activeItem?.metadata.sizeBytes,
      effectiveMarginRatio,
      planTier,
    ]
  );

  // Compute effective max scale height from Free/Pro rules
  const resolveMaxScaleHeight = (autoRecommended: number | null): number | null => {
    if (planTier === 'free') {
      return Math.min(720, autoRecommended ?? 720);
    }
    if (resolutionCap === 'source') return null;
    if (resolutionCap === 'auto') return autoRecommended;
    return resolutionCap;
  };

  const effectiveResolutionLabel = useMemo(() => {
    const h = resolveMaxScaleHeight(bitrateBlueprint.recommendedScaleHeight);
    return h === null ? 'Source' : `≤${h}p`;
  }, [planTier, resolutionCap, bitrateBlueprint.recommendedScaleHeight]);

  const handleFilesSelected = async (incomingFiles: File[]) => {
    setUiError(null);

    if (ffmpegEngine.getStatus() === 'idle') {
      ffmpegEngine
        .ensureLoaded((status, msg) => {
          setEngineStatus(status);
          if (msg) setEngineMessage(msg);
        })
        .catch(() => undefined);
    }

    if (planLimits.maxBatchFiles === 1 && incomingFiles.length > 1) {
      setUiError('Free mode handles 1 file at a time. Loaded the first file.');
    }

    const filesToProcess =
      planLimits.maxBatchFiles === 1
        ? incomingFiles.slice(0, 1)
        : incomingFiles.slice(0, planLimits.maxBatchFiles);

    const newItems: VideoQueueItem[] = [];

    for (const file of filesToProcess) {
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > planLimits.maxInputSizeMB) {
        setUiError(
          `"${file.name}" (${fileSizeMB.toFixed(1)} MB) exceeds the ${
            planLimits.maxInputSizeMB
          } MB ${planLimits.displayName} limit.`
        );
        if (planTier === 'free') {
          setIsProModalOpen(true);
        }
        continue;
      }

      try {
        const metadata = await readVideoMetadata(file);
        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          metadata,
          status: 'queued',
          progress: 0,
          statusMessage: 'Ready',
        });
      } catch (err) {
        setUiError(
          err instanceof Error ? err.message : `Could not read "${file.name}".`
        );
      }
    }

    if (newItems.length === 0) return;

    if (planLimits.maxBatchFiles === 1) {
      queue.forEach((old) => {
        URL.revokeObjectURL(old.metadata.objectUrl);
        if (old.result) URL.revokeObjectURL(old.result.url);
      });
      const single = newItems[0];
      setQueue([single]);
      setActiveId(single.id);
      setTrimEnabled(false);
      setTrimStart(0);
      setTrimEnd(Number(single.metadata.durationSeconds.toFixed(1)));
    } else {
      setQueue((prev) => [...prev, ...newItems].slice(0, planLimits.maxBatchFiles));
      if (!activeId) {
        const first = newItems[0];
        setActiveId(first.id);
        setTrimEnabled(false);
        setTrimStart(0);
        setTrimEnd(Number(first.metadata.durationSeconds.toFixed(1)));
      }
    }
  };

  const handleSelectQueueItem = (id: string) => {
    setActiveId(id);
    const target = queue.find((i) => i.id === id);
    if (target) {
      setTrimEnabled(false);
      setTrimStart(0);
      setTrimEnd(Number(target.metadata.durationSeconds.toFixed(1)));
    }
  };

  const handleRemoveQueueItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.metadata.objectUrl);
        if (target.result) URL.revokeObjectURL(target.result.url);
      }
      const next = prev.filter((i) => i.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? '');
      }
      return next;
    });
  };

  const handleClearAll = () => {
    queue.forEach((item) => {
      URL.revokeObjectURL(item.metadata.objectUrl);
      if (item.result) URL.revokeObjectURL(item.result.url);
    });
    setQueue([]);
    setActiveId('');
    setUiError(null);
  };

  const handleStartCompression = async () => {
    if (queue.length === 0 || isProcessing) return;
    setUiError(null);
    setIsProcessing(true);
    cancelRequestedRef.current = false;

    const itemsToEncode =
      queue.length === 1
        ? queue
        : queue.some((i) => i.status !== 'done')
        ? queue.filter((i) => i.status !== 'done')
        : queue;

    for (const item of itemsToEncode) {
      if (cancelRequestedRef.current) break;

      setActiveId(item.id);
      const useItemTrim = queue.length === 1 && trimEnabled;
      const itemDuration = useItemTrim
        ? Math.max(0.5, trimEnd - trimStart)
        : item.metadata.durationSeconds;

      const calc = calculateTargetBitrate({
        targetSizeMB: activeTargetMB,
        durationSeconds: itemDuration,
        audioBitrateKbps: audioBitrate,
        sourceSizeBytes: item.metadata.sizeBytes,
        safetyMarginRatio: effectiveMarginRatio,
        highQualityMode: planTier === 'pro',
      });

      const scaleCap = resolveMaxScaleHeight(calc.recommendedScaleHeight);

      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                status: 'compressing',
                progress: 0.02,
                statusMessage: 'Starting FFmpeg...',
                error: undefined,
              }
            : q
        )
      );

      try {
        const output = await ffmpegEngine.compressVideo(
          {
            file: item.file,
            videoBitrateKbps: calc.videoBitrateKbps,
            maxVideoBitrateKbps: calc.maxVideoBitrateKbps,
            bufSizeKbps: calc.bufSizeKbps,
            audioBitrateKbps: calc.audioBitrateKbps,
            maxScaleHeight: scaleCap,
            sourceHeight: item.metadata.height,
            targetFps: planTier === 'pro' ? targetFps : 'source',
            encoderPreset: planTier === 'pro' ? encoderPreset : 'ultrafast',
            outputSuffix: planTier === 'pro' ? outputSuffix : '-clipfit',
            trimEnabled: useItemTrim,
            trimStart,
            trimEnd,
            totalDurationSeconds: item.metadata.durationSeconds,
            highQualityMode: planTier === 'pro',
            onProgress: (ratio, statusStep) => {
              setQueue((prev) =>
                prev.map((q) =>
                  q.id === item.id
                    ? {
                        ...q,
                        progress: ratio,
                        statusMessage: statusStep,
                      }
                    : q
                )
              );
            },
          },
          (status, msg) => {
            setEngineStatus(status);
            if (msg) setEngineMessage(msg);
          }
        );

        setQueue((prev) =>
          prev.map((q) => {
            if (q.id !== item.id) return q;
            if (q.result) URL.revokeObjectURL(q.result.url);
            return {
              ...q,
              status: 'done',
              progress: 1,
              statusMessage: 'Done',
              result: output,
            };
          })
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Video compression failed.';
        const wasCancelled =
          cancelRequestedRef.current || /cancelled/i.test(message);

        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: wasCancelled ? 'cancelled' : 'error',
                  progress: 0,
                  statusMessage: wasCancelled ? 'Cancelled' : message,
                  error: wasCancelled ? undefined : message,
                }
              : q
          )
        );

        if (!wasCancelled) {
          setUiError(message);
        }
      }
    }

    setIsProcessing(false);
  };

  const handleCancelCompression = () => {
    cancelRequestedRef.current = true;
    ffmpegEngine.cancelActiveJob();
    setEngineStatus('idle');
    setEngineMessage('Reset');
    setIsProcessing(false);
  };

  const handleResetActiveResult = () => {
    if (!activeItem) return;
    setQueue((prev) =>
      prev.map((q) => {
        if (q.id !== activeItem.id) return q;
        if (q.result) URL.revokeObjectURL(q.result.url);
        return {
          ...q,
          status: 'queued',
          progress: 0,
          statusMessage: 'Ready',
          result: undefined,
        };
      })
    );
  };

  return (
    <div className="min-h-screen flex flex-col text-[#eceff4]">
      <Header
        planTier={planTier}
        onTogglePlan={handleTogglePlan}
        onOpenProModal={() => setIsProModalOpen(true)}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-7 sm:py-10">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {planTier === 'pro' ? 'ClipFit Pro Studio' : 'Video Size Compressor'}
              </h1>
            </div>
            <p className="text-xs sm:text-[13px] text-[#8a92a4] mt-0.5">
              {planTier === 'pro'
                ? 'Batch H.264 mastering • Custom MB slider, 1080p/Source cap, FPS limiter & 2 GB inputs.'
                : 'Fit any clip to Discord, Email, or custom MB limits — processed 100% locally.'}
            </p>
          </div>

          <div className="text-[11px] text-[#8a92a4] tabular-nums flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                engineStatus === 'ready'
                  ? 'bg-[#4ade80]'
                  : engineStatus === 'loading'
                  ? 'bg-[#facc15]'
                  : engineStatus === 'error'
                  ? 'bg-[#f87171]'
                  : 'bg-[#6b7280]'
              }`}
            />
            <span>
              {engineStatus === 'ready'
                ? 'FFmpeg WASM Ready'
                : engineStatus === 'loading'
                ? 'Loading WASM...'
                : engineStatus === 'error'
                ? 'Engine Error'
                : 'WASM Standby'}
            </span>
          </div>
        </div>

        <SharedArrayBufferBanner capabilities={capabilities} />

        {engineStatus === 'error' && (
          <div className="mb-4 surface-panel rounded-xl border-[#5c2b2b] px-4 py-3 text-xs text-[#f2b8b5] flex items-center justify-between gap-3">
            <span>FFmpeg engine error: {engineMessage}</span>
            <button
              type="button"
              onClick={() => {
                ffmpegEngine
                  .ensureLoaded((st, msg) => {
                    setEngineStatus(st);
                    if (msg) setEngineMessage(msg);
                  })
                  .catch(() => undefined);
              }}
              className="btn-bevel px-3 py-1 rounded-md text-white font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {uiError && (
          <div className="mb-4 surface-panel rounded-xl border-[#5c2b2b] px-4 py-3 text-xs text-[#f2b8b5] flex items-center justify-between gap-3">
            <span>{uiError}</span>
            <button
              type="button"
              onClick={() => setUiError(null)}
              className="btn-bevel px-2.5 py-1 rounded-md text-white font-semibold cursor-pointer shrink-0"
            >
              Close
            </button>
          </div>
        )}

        {!activeItem ? (
          <div className="space-y-4">
            <DropZone
              planLimits={planLimits}
              onFilesSelected={handleFilesSelected}
              onOpenProModal={() => setIsProModalOpen(true)}
            />

            <ProStudioPanel
              planTier={planTier}
              resolutionCap={resolutionCap}
              onChangeResolutionCap={setResolutionCap}
              targetFps={targetFps}
              onChangeTargetFps={setTargetFps}
              encoderPreset={encoderPreset}
              onChangeEncoderPreset={setEncoderPreset}
              outputSuffix={outputSuffix}
              onChangeOutputSuffix={setOutputSuffix}
              safetyMarginPct={safetyMarginPct}
              onChangeSafetyMarginPct={setSafetyMarginPct}
              onOpenProModal={() => setIsProModalOpen(true)}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {!isProcessing && (
              <DropZone
                planLimits={planLimits}
                onFilesSelected={handleFilesSelected}
                onOpenProModal={() => setIsProModalOpen(true)}
                compact
              />
            )}

            <BatchQueueList
              items={queue}
              activeId={activeItem.id}
              isPro={planTier === 'pro'}
              onSelectId={handleSelectQueueItem}
              onRemoveId={handleRemoveQueueItem}
              isProcessing={isProcessing}
            />

            {/* Source Clip Card with Inset Frame Preview */}
            <div className="surface-panel rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3.5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="surface-inset w-20 h-13 rounded-lg overflow-hidden bg-black shrink-0 hidden sm:flex items-center justify-center">
                  <video
                    src={activeItem.metadata.objectUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {activeItem.file.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#9aa2b4] tabular-nums mt-1">
                    <span className="surface-inset px-2 py-0.5 rounded text-[#dce2ee] font-medium">
                      {formatFileSizeMB(activeItem.metadata.sizeBytes)}
                    </span>
                    <span className="surface-inset px-2 py-0.5 rounded">
                      {formatDuration(activeItem.metadata.durationSeconds)} (
                      {activeItem.metadata.durationSeconds.toFixed(1)}s)
                    </span>
                    <span className="surface-inset px-2 py-0.5 rounded">
                      {activeItem.metadata.width}×{activeItem.metadata.height}
                    </span>
                  </div>
                </div>
              </div>

              {!isProcessing && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="btn-bevel inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#c9d1e0] hover:text-white shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {queue.length > 1 ? 'Clear All' : 'Remove'}
                </button>
              )}
            </div>

            {/* Active Compression Progress Panel */}
            {isProcessing && (
              <div className="surface-panel rounded-xl p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate tabular-nums">
                      Encoding {activeItem.file.name} -&gt; {activeTargetMB} MB limit
                    </p>
                    <p className="text-xs text-[#8a92a4] mt-0.5 truncate tabular-nums">
                      {activeItem.statusMessage}
                    </p>
                  </div>
                  <span className="text-base font-bold text-white tabular-nums shrink-0">
                    {Math.round(activeItem.progress * 100)}%
                  </span>
                </div>

                <div className="surface-inset w-full h-3 rounded-md p-0.5 overflow-hidden">
                  <div
                    className="h-full rounded-[3px] bg-gradient-to-b from-[#4b8df8] to-[#2563eb] transition-all duration-150"
                    style={{
                      width: `${Math.max(3, Math.round(activeItem.progress * 100))}%`,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[11px] text-[#8a92a4]">
                    Keep this tab open until encoding completes
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelCompression}
                    className="btn-bevel px-3 py-1.5 rounded-lg text-xs font-semibold text-[#dce2ee] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Result Preview or Controls */}
            {!isProcessing && activeItem.result ? (
              <ResultPreview
                originalSizeBytes={activeItem.metadata.sizeBytes}
                targetSizeMB={activeTargetMB}
                result={activeItem.result}
                onCompressAgain={handleResetActiveResult}
              />
            ) : (
              !isProcessing && (
                <>
                  <CompressionControls
                    planLimits={planLimits}
                    selectedPresetId={selectedPresetId}
                    onSelectPreset={(presetId) => setSelectedPresetId(presetId)}
                    customTargetMB={customTargetMB}
                    onChangeCustomTargetMB={setCustomTargetMB}
                    audioBitrate={audioBitrate}
                    onChangeAudioBitrate={setAudioBitrate}
                    trimEnabled={trimEnabled}
                    onToggleTrim={setTrimEnabled}
                    trimStart={trimStart}
                    trimEnd={trimEnd}
                    maxDuration={activeItem.metadata.durationSeconds}
                    onChangeTrimRange={(s, e) => {
                      setTrimStart(s);
                      setTrimEnd(e);
                    }}
                    effectiveResolutionLabel={effectiveResolutionLabel}
                    targetFps={planTier === 'pro' ? targetFps : 'source'}
                    calculation={bitrateBlueprint}
                    onOpenProModal={() => setIsProModalOpen(true)}
                    disabled={isProcessing}
                  />

                  <ProStudioPanel
                    planTier={planTier}
                    resolutionCap={resolutionCap}
                    onChangeResolutionCap={setResolutionCap}
                    targetFps={targetFps}
                    onChangeTargetFps={setTargetFps}
                    encoderPreset={encoderPreset}
                    onChangeEncoderPreset={setEncoderPreset}
                    outputSuffix={outputSuffix}
                    onChangeOutputSuffix={setOutputSuffix}
                    safetyMarginPct={safetyMarginPct}
                    onChangeSafetyMarginPct={setSafetyMarginPct}
                    onOpenProModal={() => setIsProModalOpen(true)}
                    disabled={isProcessing}
                  />

                  {/* Bottom Action Bar Panel */}
                  <div className="surface-panel rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#9aa2b4] tabular-nums">
                      <span>{formatFileSizeMB(activeItem.metadata.sizeBytes)}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#6b7280]" />
                      <strong className="text-white font-bold">
                        ≤ {activeTargetMB} MB MP4 ({effectiveResolutionLabel})
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartCompression}
                      className="btn-primary-bevel w-full sm:w-auto px-6 py-2.5 rounded-lg text-xs font-bold text-white cursor-pointer tabular-nums"
                    >
                      {queue.length > 1
                        ? `Compress ${queue.length} Clips (${activeTargetMB} MB each)`
                        : `Compress to ${activeTargetMB} MB`}
                    </button>
                  </div>
                </>
              )
            )}
          </div>
        )}
      </main>

      <ProModal
        isOpen={isProModalOpen}
        onClose={() => setIsProModalOpen(false)}
        planTier={planTier}
        onActivateProDemo={() => handleTogglePlan('pro')}
      />
    </div>
  );
};

export default App;
