import React from 'react';
import { EnvironmentCapabilities } from '../utils/environment';

interface SharedArrayBufferBannerProps {
  capabilities: EnvironmentCapabilities;
}

export const SharedArrayBufferBanner: React.FC<SharedArrayBufferBannerProps> = ({
  capabilities,
}) => {
  if (!capabilities.hasWebAssembly) {
    return (
      <div className="mb-4 rounded-md border border-[#5c2b2b] bg-[#1e1515] px-4 py-3 text-xs text-[#f2b8b5]">
        <p className="font-semibold text-white">WebAssembly not supported</p>
        <p className="mt-1">
          This browser cannot run local video encoding. Open ClipFit in a desktop or mobile version of
          Chrome, Edge, Firefox, or Safari.
        </p>
      </div>
    );
  }

  if (!capabilities.hasSharedArrayBuffer || !capabilities.isCrossOriginIsolated) {
    return (
      <div className="mb-4 rounded-md border border-[#4b3f24] bg-[#1c1913] px-4 py-3 text-xs text-[#d8c494]">
        <p className="font-semibold text-white">SharedArrayBuffer is not available</p>
        <p className="mt-1">
          Cross-origin isolation headers (<code>COOP: same-origin</code>,{' '}
          <code>COEP: require-corp</code>) are inactive. Running in standard single-thread WebAssembly mode.
        </p>
      </div>
    );
  }

  return null;
};
