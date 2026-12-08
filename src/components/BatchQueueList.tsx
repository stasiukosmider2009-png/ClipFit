import React from 'react';
import { CheckCircle2, Crown, Download, Film, Loader2, Trash2 } from 'lucide-react';
import { CompressionJobOutput } from '../services/ffmpegService';
import { VideoMetadata, formatDuration, formatFileSizeMB } from '../utils/videoMetadata';

export type QueueItemStatus = 'queued' | 'compressing' | 'done' | 'error' | 'cancelled';

export interface VideoQueueItem {
  id: string;
  file: File;
  metadata: VideoMetadata;
  status: QueueItemStatus;
  progress: number;
  statusMessage: string;
  error?: string;
  result?: CompressionJobOutput;
}

interface BatchQueueListProps {
  items: VideoQueueItem[];
  activeId: string;
  isPro: boolean;
  onSelectId: (id: string) => void;
  onRemoveId: (id: string) => void;
  isProcessing: boolean;
}

export const BatchQueueList: React.FC<BatchQueueListProps> = ({
  items,
  activeId,
  isPro,
  onSelectId,
  onRemoveId,
  isProcessing,
}) => {
  if (!isPro && items.length <= 1) return null;
  if (items.length === 0) return null;

  const totalInputBytes = items.reduce((acc, item) => acc + item.metadata.sizeBytes, 0);
  const completedItems = items.filter((i) => i.result);

  const handleDownloadAll = () => {
    completedItems.forEach((item, idx) => {
      if (!item.result) return;
      window.setTimeout(() => {
        if (!item.result) return;
        const a = document.createElement('a');
        a.href = item.result.url;
        a.download = item.result.outputFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 250);
    });
  };

  return (
    <div className="panel-pro-studio rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="badge-pro-bevel inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
            <Crown className="w-2.5 h-2.5" />
            Batch Queue
          </span>
          <span className="font-semibold text-white tabular-nums">
            {items.length} / 20 clips • {formatFileSizeMB(totalInputBytes)} total
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#8a92a4] tabular-nums">
            {completedItems.length}/{items.length} ready
          </span>
          {completedItems.length > 1 && (
            <button
              type="button"
              onClick={handleDownloadAll}
              className="btn-primary-bevel inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold text-white cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Download All ({completedItems.length})
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
        {items.map((item, idx) => {
          const isSelected = item.id === activeId;
          return (
            <div
              key={item.id}
              onClick={() => onSelectId(item.id)}
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                isSelected
                  ? 'tile-bevel text-white border-[#3b82f6]'
                  : 'surface-inset text-[#dce2ee] hover:border-[#353b49]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[11px] font-mono text-[#7c8496] w-4 shrink-0 tabular-nums">
                  {idx + 1}.
                </span>
                {item.status === 'compressing' ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#3b82f6] animate-spin shrink-0" />
                ) : item.status === 'done' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
                ) : (
                  <Film className="w-3.5 h-3.5 text-[#8a92a4] shrink-0" />
                )}

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{item.file.name}</p>
                  <div className="flex items-center gap-2 text-[11px] text-[#8a92a4] tabular-nums mt-0.5">
                    <span>{formatFileSizeMB(item.metadata.sizeBytes)}</span>
                    <span>•</span>
                    <span>{formatDuration(item.metadata.durationSeconds)}</span>
                    {item.result && (
                      <>
                        <span>-&gt;</span>
                        <span className="text-[#86efac] font-semibold">
                          {formatFileSizeMB(item.result.sizeBytes)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.result && (
                  <a
                    href={item.result.url}
                    download={item.result.outputFileName}
                    onClick={(e) => e.stopPropagation()}
                    className="btn-primary-bevel inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-white text-[11px] font-semibold"
                  >
                    <Download className="w-3 h-3" />
                    Save
                  </a>
                )}

                {!isProcessing && (
                  <button
                    type="button"
                    aria-label="Remove from queue"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveId(item.id);
                    }}
                    className="btn-bevel p-1.5 rounded-md text-[#9aa2b4] hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
