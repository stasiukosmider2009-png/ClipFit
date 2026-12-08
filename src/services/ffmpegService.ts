import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';
export type EncoderSpeedPreset = 'ultrafast' | 'veryfast' | 'medium';
export type TargetFpsOption = 'source' | 60 | 30 | 24;
export type ResolutionCapOption = 'auto' | 480 | 720 | 1080 | 'source';

export interface CompressionJobOptions {
  file: File;
  videoBitrateKbps: number;
  maxVideoBitrateKbps: number;
  bufSizeKbps: number;
  audioBitrateKbps: number;
  maxScaleHeight: number | null;
  sourceHeight: number;
  targetFps?: TargetFpsOption;
  encoderPreset?: EncoderSpeedPreset;
  outputSuffix?: string;
  trimEnabled: boolean;
  trimStart: number;
  trimEnd: number;
  totalDurationSeconds: number;
  highQualityMode: boolean;
  onProgress: (ratio: number, statusStep: string) => void;
}

export interface CompressionJobOutput {
  blob: Blob;
  url: string;
  sizeBytes: number;
  outputFileName: string;
  elapsedMs: number;
}

class FFmpegEngineService {
  private ffmpeg: FFmpeg | null = null;
  private status: EngineStatus = 'idle';
  private loadPromise: Promise<FFmpeg> | null = null;
  private isMultiThreaded = false;
  private activeAbortFlag = false;

  public getStatus(): EngineStatus {
    return this.status;
  }

  public getIsMultiThreaded(): boolean {
    return this.isMultiThreaded;
  }

  /**
   * Lazily imports and initializes @ffmpeg/ffmpeg + WASM core.
   * Uses local Vite asset URLs (so Cross-Origin-Embedder-Policy: require-corp works reliably without CDN CORS issues).
   */
  public async ensureLoaded(
    onStatusChange?: (status: EngineStatus, message?: string) => void
  ): Promise<FFmpeg> {
    if (this.ffmpeg && this.status === 'ready') {
      return this.ffmpeg;
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.status = 'loading';
    onStatusChange?.('loading', 'Initializing local FFmpeg WebAssembly engine...');

    this.loadPromise = (async () => {
      try {
        const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
          import('@ffmpeg/ffmpeg'),
          import('@ffmpeg/util'),
        ]);

        const instance = new FFmpeg();
        const origin = typeof window !== 'undefined' ? window.location.origin : '';

        // Load rock-solid @ffmpeg/core WASM engine (zero pthread deadlock risk across all browsers & libx264 presets)
        const [coreURL, wasmURL] = await Promise.all([
          toBlobURL(`${origin}/ffmpeg/st/ffmpeg-core.js`, 'text/javascript'),
          toBlobURL(`${origin}/ffmpeg/st/ffmpeg-core.wasm`, 'application/wasm'),
        ]);

        await instance.load({ coreURL, wasmURL });
        this.isMultiThreaded =
          typeof SharedArrayBuffer !== 'undefined' &&
          typeof window !== 'undefined' &&
          Boolean(window.crossOriginIsolated);

        this.ffmpeg = instance;
        this.status = 'ready';
        onStatusChange?.('ready', 'FFmpeg WebAssembly engine ready');
        return instance;
      } catch (err) {
        this.status = 'error';
        this.loadPromise = null;
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to initialize FFmpeg WebAssembly engine.';
        onStatusChange?.('error', msg);
        throw new Error(msg);
      }
    })();

    return this.loadPromise;
  }

  public cancelActiveJob(): void {
    this.activeAbortFlag = true;
    if (this.ffmpeg) {
      try {
        this.ffmpeg.terminate();
      } catch {
        // Ignore terminate errors
      }
      this.ffmpeg = null;
      this.loadPromise = null;
      this.status = 'idle';
    }
  }

  public async compressVideo(
    options: CompressionJobOptions,
    onEngineState?: (status: EngineStatus, message?: string) => void
  ): Promise<CompressionJobOutput> {
    this.activeAbortFlag = false;
    const startedAt = performance.now();

    options.onProgress(0.02, 'Loading local FFmpeg WebAssembly core...');
    const ffmpeg = await this.ensureLoaded(onEngineState);

    if (this.activeAbortFlag) {
      throw new Error('Compression cancelled by user.');
    }

    const { fetchFile } = await import('@ffmpeg/util');

    const safeExtMatch = options.file.name.match(/\.[a-zA-Z0-9]+$/);
    const inputExt = safeExtMatch ? safeExtMatch[0].toLowerCase() : '.mp4';
    const jobId = Date.now().toString(36);
    const inputName = `input_${jobId}${inputExt}`;
    const outputName = `output_${jobId}.mp4`;

    const effectiveDuration = options.trimEnabled
      ? Math.max(0.5, options.trimEnd - options.trimStart)
      : Math.max(0.5, options.totalDurationSeconds);

    const progressHandler = ({ progress, time }: { progress: number; time: number }) => {
      let computedRatio = 0;
      if (typeof time === 'number' && time > 0 && effectiveDuration > 0) {
        // FFmpeg reports `time` in microseconds
        const currentSeconds = time / 1_000_000;
        computedRatio = Math.min(0.98, Math.max(0.05, currentSeconds / effectiveDuration));
      } else if (typeof progress === 'number' && progress >= 0 && progress <= 1) {
        computedRatio = Math.min(0.98, Math.max(0.05, progress));
      }

      const pct = Math.round(computedRatio * 100);
      options.onProgress(
        computedRatio,
        `Encoding H.264 video stream (${pct}%) at ${options.videoBitrateKbps} kbps...`
      );
    };

    ffmpeg.on('progress', progressHandler);

    try {
      options.onProgress(0.04, 'Reading video file into browser memory...');
      await ffmpeg.writeFile(inputName, await fetchFile(options.file));

      if (this.activeAbortFlag) {
        throw new Error('Compression cancelled by user.');
      }

      const args: string[] = [];

      if (options.trimEnabled) {
        args.push('-ss', options.trimStart.toFixed(2));
        args.push('-to', options.trimEnd.toFixed(2));
      }

      args.push('-i', inputName);

      // Video filter chain: optional scaling + optional FPS cap
      const vfFilters: string[] = [];
      if (options.maxScaleHeight && options.sourceHeight > options.maxScaleHeight) {
        vfFilters.push(`scale=-2:'min(${options.maxScaleHeight},ih)':flags=lanczos`);
      } else {
        vfFilters.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');
      }

      if (options.targetFps && options.targetFps !== 'source') {
        vfFilters.push(`fps=${options.targetFps}`);
      }

      args.push('-vf', vfFilters.join(','));

      const chosenPreset: EncoderSpeedPreset =
        options.encoderPreset ?? (options.highQualityMode ? 'veryfast' : 'ultrafast');

      args.push(
        '-c:v',
        'libx264',
        '-preset',
        chosenPreset,
        '-b:v',
        `${options.videoBitrateKbps}k`,
        '-maxrate',
        `${options.maxVideoBitrateKbps}k`,
        '-bufsize',
        `${options.bufSizeKbps}k`,
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart'
      );

      if (options.audioBitrateKbps <= 0) {
        args.push('-an');
      } else {
        args.push('-c:a', 'aac', '-b:a', `${options.audioBitrateKbps}k`, '-ac', '2');
      }

      args.push('-y', outputName);

      options.onProgress(0.06, 'Starting H.264 video compression...');
      const exitCode = await ffmpeg.exec(args);

      if (this.activeAbortFlag) {
        throw new Error('Compression cancelled by user.');
      }

      if (exitCode !== 0) {
        throw new Error(`FFmpeg exited with code ${exitCode}. Try another video format or trim range.`);
      }

      options.onProgress(0.99, 'Finalizing MP4 container...');
      const data = await ffmpeg.readFile(outputName);
      const uint8 =
        data instanceof Uint8Array
          ? data
          : new TextEncoder().encode(String(data));

      const blob = new Blob([uint8], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      const baseName = options.file.name.replace(/\.[^/.]+$/, '');
      const cleanSuffix = (options.outputSuffix ?? '-clipfit')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 24);
      const outputFileName = `${baseName}${cleanSuffix || '-clipfit'}.mp4`;

      // Cleanup virtual FS memory
      await ffmpeg.deleteFile(inputName).catch(() => undefined);
      await ffmpeg.deleteFile(outputName).catch(() => undefined);

      options.onProgress(1, 'Compression complete!');

      return {
        blob,
        url,
        sizeBytes: blob.size,
        outputFileName,
        elapsedMs: Math.round(performance.now() - startedAt),
      };
    } catch (err) {
      if (this.activeAbortFlag) {
        throw new Error('Compression cancelled.');
      }
      throw err instanceof Error ? err : new Error('Unexpected compression failure.');
    } finally {
      if (this.ffmpeg) {
        this.ffmpeg.off('progress', progressHandler);
      }
    }
  }
}

export const ffmpegEngine = new FFmpegEngineService();
