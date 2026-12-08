/**
 * Generates a short synthetic WebM video clip directly in the browser using Canvas + MediaRecorder
 * so users (and automated tests) can try ClipFit with 1 click even if they don't have a video handy.
 */
export async function createDemoVideoFile(durationMs = 2500): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  const stream = canvas.captureStream(30);
  const mimeCandidates = [
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  const selectedMime =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    '';

  const recorder = selectedMime
    ? new MediaRecorder(stream, { mimeType: selectedMime, videoBitsPerSecond: 2_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<File>((resolve, reject) => {
    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = elapsed / 1000;

      // Animated gradient background
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.5, '#4c1d95');
      grad.addColorStop(1, '#064e3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Moving orb
      const cx = canvas.width * (0.2 + 0.6 * ((Math.sin(t * 3) + 1) / 2));
      const cy = canvas.height * (0.35 + 0.3 * ((Math.cos(t * 2.3) + 1) / 2));
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fillStyle = '#a78bfa';
      ctx.fill();

      // Overlay text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('ClipFit Sample Clip', 32, 56);
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`Time: ${t.toFixed(2)}s • 640x360`, 32, 86);

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        cancelAnimationFrame(rafId);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    };

    recorder.onerror = () => {
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((tr) => tr.stop());
      reject(new Error('Failed to generate sample clip.'));
    };

    recorder.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: selectedMime || 'video/webm' });
      const file = new File([blob], `sample-gameplay-clip.${ext}`, {
        type: blob.type || 'video/webm',
      });
      resolve(file);
    };

    recorder.start(100);
    rafId = requestAnimationFrame(renderFrame);
  });
}
