export interface VideoMetadata {
  durationSeconds: number;
  width: number;
  height: number;
  sizeBytes: number;
  sizeMB: number;
  objectUrl: string;
}

export function formatFileSizeMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return `${mb.toFixed(1)} MB`;
  return `${mb.toFixed(2)} MB`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSecs = Math.round(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function parseTimeInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }

  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function readVideoMetadata(file: File, fallbackDurationSeconds?: number): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanupListeners = () => {
      video.onloadedmetadata = null;
      video.ondurationchange = null;
      video.onerror = null;
    };

    const finalize = (dur: number) => {
      cleanupListeners();
      const safeDur =
        Number.isFinite(dur) && dur > 0
          ? dur
          : fallbackDurationSeconds && fallbackDurationSeconds > 0
          ? fallbackDurationSeconds
          : 1;
      resolve({
        durationSeconds: safeDur,
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        sizeBytes: file.size,
        sizeMB: file.size / (1024 * 1024),
        objectUrl,
      });
    };

    video.onloadedmetadata = () => {
      if (video.duration === Infinity || Number.isNaN(video.duration)) {
        // WebM blobs recorded via MediaRecorder lack duration header until seeked to end
        video.ondurationchange = () => {
          if (Number.isFinite(video.duration) && video.duration > 0) {
            video.currentTime = 0;
            finalize(video.duration);
          }
        };
        video.currentTime = 1e10;
        window.setTimeout(() => {
          if (video.onloadedmetadata || video.ondurationchange) {
            finalize(video.duration);
          }
        }, 400);
        return;
      }
      finalize(video.duration);
    };

    video.onerror = () => {
      cleanupListeners();
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read video metadata. Make sure this is a valid video file (MP4, MOV, WebM, MKV).'));
    };

    video.src = objectUrl;
  });
}
