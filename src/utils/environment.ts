export interface EnvironmentCapabilities {
  hasSharedArrayBuffer: boolean;
  isCrossOriginIsolated: boolean;
  hasWebAssembly: boolean;
}

export function detectEnvironmentCapabilities(): EnvironmentCapabilities {
  const hasSharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';
  const isCrossOriginIsolated =
    typeof window !== 'undefined' && Boolean(window.crossOriginIsolated);
  const hasWebAssembly = typeof WebAssembly !== 'undefined';

  return {
    hasSharedArrayBuffer,
    isCrossOriginIsolated,
    hasWebAssembly,
  };
}
