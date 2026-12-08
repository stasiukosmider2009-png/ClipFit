import React, { useRef, useState } from 'react';
import { Crown, FileVideo, FolderOpen, Layers, Play, Plus } from 'lucide-react';
import { PlanLimits } from '../config/planLimits';
import { createDemoVideoFile } from '../utils/demoClipGenerator';

interface DropZoneProps {
  planLimits: PlanLimits;
  onFilesSelected: (files: File[]) => void;
  onOpenProModal: () => void;
  compact?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  planLimits,
  onFilesSelected,
  onOpenProModal,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);

  const allowMultiple = planLimits.maxBatchFiles > 1;

  const handleLoadDemoClip = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGeneratingDemo) return;
    setIsGeneratingDemo(true);
    try {
      const demoFile = await createDemoVideoFile(2400);
      onFilesSelected([demoFile]);
    } finally {
      setIsGeneratingDemo(false);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(f.name)
    );
    if (droppedFiles.length > 0) {
      onFilesSelected(droppedFiles);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      onFilesSelected(files);
    }
    e.target.value = '';
  };

  if (compact) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`${
          allowMultiple ? 'panel-pro-studio' : 'surface-panel'
        } rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
          isDragging ? 'border-[#3b82f6]' : 'hover:border-[#383e4c]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*,.mp4,.mov,.webm,.mkv,.avi,.m4v"
          multiple={allowMultiple}
          onChange={handleInputChange}
          className="hidden"
        />

        <div className="flex items-center gap-2.5 text-xs">
          <div className="w-7 h-7 rounded-md btn-bevel flex items-center justify-center text-[#c9d1e0]">
            <Plus className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-semibold text-white">
              {allowMultiple ? 'Drop or add more clips to Batch Queue' : 'Replace video file'}
            </span>
            <span className="text-[#8a92a4] ml-2 hidden sm:inline tabular-nums">
              Up to {planLimits.maxInputSizeMB >= 1024 ? '2 GB' : `${planLimits.maxInputSizeMB} MB`} per clip
            </span>
          </div>
        </div>

        {allowMultiple ? (
          <button
            type="button"
            disabled={isGeneratingDemo}
            onClick={handleLoadDemoClip}
            className="btn-bevel px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#dce2ee] cursor-pointer"
          >
            {isGeneratingDemo ? 'Adding...' : '+ Add Sample Clip'}
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenProModal();
            }}
            className="btn-bevel inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#fbbf24] cursor-pointer"
          >
            <Crown className="w-3 h-3" />
            Batch Queue • Pro
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`${allowMultiple ? 'panel-pro-studio' : 'surface-panel'} rounded-xl p-3 sm:p-4`}>
      {allowMultiple && (
        <div className="mb-2.5 px-1 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="badge-pro-bevel inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
              <Layers className="w-2.5 h-2.5" />
              Batch Studio Active
            </span>
            <span className="text-[#c9d1e0] font-medium">
              Multi-file queue unlocked (up to 20 clips • 2 GB max each)
            </span>
          </div>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`surface-inset rounded-lg border border-dashed transition-all cursor-pointer px-6 py-11 sm:py-14 ${
          isDragging
            ? 'border-[#3b82f6] bg-[#131924]'
            : allowMultiple
            ? 'border-[#463a28] hover:border-[#6b5638]'
            : 'border-[#2c313d] hover:border-[#42495a]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*,.mp4,.mov,.webm,.mkv,.avi,.m4v"
          multiple={allowMultiple}
          onChange={handleInputChange}
          className="hidden"
        />

        <div className="flex flex-col items-center text-center max-w-md mx-auto">
          <div className="w-13 h-13 rounded-xl btn-bevel flex items-center justify-center mb-4 text-[#d8dee9]">
            {allowMultiple ? (
              <Layers className="w-6 h-6 text-[#f59e0b]" />
            ) : (
              <FileVideo className="w-6 h-6 text-[#3b82f6]" />
            )}
          </div>

          <h2 className="text-base sm:text-lg font-semibold text-white tracking-tight">
            {allowMultiple
              ? 'Drop up to 20 video clips for batch compression'
              : 'Drop your video clip here'}
          </h2>
          <p className="text-xs text-[#8a92a4] mt-1 tabular-nums">
            MP4, MOV, WebM, MKV • Up to{' '}
            {planLimits.maxInputSizeMB >= 1024 ? '2 GB' : `${planLimits.maxInputSizeMB} MB`} •
            Encoded locally on your CPU
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="btn-primary-bevel inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              {allowMultiple ? 'Choose Video Files' : 'Choose Video File'}
            </button>

            <button
              type="button"
              onClick={handleLoadDemoClip}
              disabled={isGeneratingDemo}
              className="btn-bevel inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#d1d7e3] cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current text-[#8a92a4]" />
              {isGeneratingDemo ? 'Generating...' : 'Load Sample Clip'}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 px-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8a92a4] tabular-nums">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>Targets:</span>
          <span className="px-2 py-0.5 rounded surface-inset text-[#c9d1e0]">10 MB Discord</span>
          <span className="px-2 py-0.5 rounded surface-inset text-[#c9d1e0]">25 MB Email</span>
          <span className="px-2 py-0.5 rounded surface-inset text-[#c9d1e0]">50 MB Slack</span>
          {allowMultiple && (
            <span className="px-2 py-0.5 rounded surface-inset text-[#fbbf24]">
              Custom 1–1000 MB
            </span>
          )}
        </div>
        <span>Zero cloud uploads</span>
      </div>
    </div>
  );
};
