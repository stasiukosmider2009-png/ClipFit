import React from 'react';
import { Check, Download, SlidersHorizontal } from 'lucide-react';
import { CompressionJobOutput } from '../services/ffmpegService';
import { formatFileSizeMB } from '../utils/videoMetadata';

interface ResultPreviewProps {
  originalSizeBytes: number;
  targetSizeMB: number;
  result: CompressionJobOutput;
  onCompressAgain: () => void;
}

export const ResultPreview: React.FC<ResultPreviewProps> = ({
  originalSizeBytes,
  targetSizeMB,
  result,
  onCompressAgain,
}) => {
  const savedRatio =
    originalSizeBytes > 0
      ? Math.round((1 - result.sizeBytes / originalSizeBytes) * 100)
      : 0;
  const outputMB = result.sizeBytes / (1024 * 1024);
  const fitsTarget = outputMB <= targetSizeMB;

  return (
    <div className="surface-panel rounded-xl divide-y divide-[#262a34] overflow-hidden">
      {/* Result Header */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg btn-bevel flex items-center justify-center text-[#4ade80] shrink-0">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              {fitsTarget ? `Ready • Fits under ${targetSizeMB} MB` : 'Compression complete'}
            </h3>
            <p className="text-xs text-[#8a92a4] tabular-nums mt-0.5">
              {result.outputFileName} • Encoded in {(result.elapsedMs / 1000).toFixed(1)}s
            </p>
          </div>
        </div>

        <div className="surface-inset inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs tabular-nums self-start sm:self-auto">
          <span className="text-[#9aa2b4]">{formatFileSizeMB(originalSizeBytes)}</span>
          <span className="text-[#6b7280]">-&gt;</span>
          <strong className="text-white font-bold">{formatFileSizeMB(result.sizeBytes)}</strong>
          {savedRatio > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-[#15281e] border border-[#224732] text-[#86efac] font-semibold text-[11px]">
              -{savedRatio}%
            </span>
          )}
        </div>
      </div>

      {/* Video Player inside Inset Well */}
      <div className="p-4 bg-[#101216]">
        <div className="surface-inset rounded-lg overflow-hidden bg-black aspect-video max-h-[370px] w-full flex items-center justify-center">
          <video
            src={result.url}
            controls
            playsInline
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCompressAgain}
          className="btn-bevel w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-[#dce2ee] cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Change Settings
        </button>

        <a
          href={result.url}
          download={result.outputFileName}
          className="btn-primary-bevel w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-white tabular-nums"
        >
          <Download className="w-4 h-4" />
          Download MP4 ({formatFileSizeMB(result.sizeBytes)})
        </a>
      </div>
    </div>
  );
};
