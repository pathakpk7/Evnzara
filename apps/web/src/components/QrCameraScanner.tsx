'use client';

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, VideoOff } from 'lucide-react';

interface QrCameraScannerProps {
  onScan: (passCode: string) => void;
  label?: string;
}

function extractPassCode(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { passCode?: string };
      if (parsed.passCode) return parsed.passCode.trim();
    } catch {
      // Fall back to raw text
    }
  }
  return trimmed;
}

export function QrCameraScanner({ onScan, label = 'Camera QR Scan' }: QrCameraScannerProps) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let lastTick = 0;

    const startCamera = async () => {
      setError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError('Camera access is not supported in this browser.');
          setActive(false);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const tick = (now: number) => {
          if (cancelled) return;
          if (now - lastTick >= 120 && video.readyState === video.HAVE_ENOUGH_DATA) {
            lastTick = now;
            const canvas = canvasRef.current;
            if (canvas && video.videoWidth > 0 && video.videoHeight > 0) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(img.data, img.width, img.height, {
                  inversionAttempts: 'dontInvert',
                });
                if (code?.data) {
                  const extracted = extractPassCode(code.data);
                  const prev = lastScannedRef.current;
                  if (extracted && (extracted !== prev.code || now - prev.at > 2500)) {
                    lastScannedRef.current = { code: extracted, at: now };
                    onScanRef.current(extracted);
                    setActive(false);
                    return;
                  }
                }
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to start camera');
        setActive(false);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [active]);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setActive((prev) => !prev)}
        className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
          active
            ? 'bg-red-500/15 border-red-400/40 text-red-200'
            : 'border-[#CFAA7C]/40 bg-[#CFAA7C]/10 text-[#CFAA7C] hover:bg-[#CFAA7C]/20'
        }`}
      >
        {active ? <VideoOff size={13} /> : <Camera size={13} />}
        <span>{active ? 'Stop Camera' : label}</span>
      </button>

      {error && (
        <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-400/30 text-[11px] text-red-200">
          {error}
        </div>
      )}

      {active && (
        <div className="relative rounded-2xl overflow-hidden border border-[#CFAA7C]/50 bg-black">
          <video ref={videoRef} playsInline muted className="w-full max-h-64 object-cover" />
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-40 h-40 rounded-2xl border-2 border-[#CFAA7C]/80 shadow-[0_0_0_9999px_rgba(5,13,22,0.35)]" />
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </div>
  );
}
