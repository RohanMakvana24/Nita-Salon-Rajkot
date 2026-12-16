'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye } from 'lucide-react';

interface FoilScratchCodeProps {
  offerId: string;
  code: string;
  isLight: boolean;
  isRevealed: boolean;
  onReveal: (offerId: string) => void;
}

const GRID_COLS = 18;
const GRID_ROWS = 6;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;

export const FoilScratchCode: React.FC<FoilScratchCodeProps> = ({
  offerId,
  code,
  isLight,
  isRevealed,
  onReveal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isScratchingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const cellsRef = useRef<Uint8Array>(new Uint8Array(TOTAL_CELLS));
  const [copied, setCopied] = useState(false);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Brushed champagne-gold foil gradient
    const grad = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    grad.addColorStop(0, '#C8B074');
    grad.addColorStop(0.28, '#DFCA93');
    grad.addColorStop(0.54, '#B99C5E');
    grad.addColorStop(0.82, '#E6D4A2');
    grad.addColorStop(1, '#AE9254');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Subtle brushed foil micro-grain lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    for (let x = -rect.height; x < rect.width + rect.height; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + rect.height, rect.height);
      ctx.stroke();
    }

    // Fine inner border rule
    ctx.strokeStyle = 'rgba(57, 70, 56, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(5.5, 5.5, rect.width - 11, rect.height - 11);

    // Embossed foil prompt
    ctx.fillStyle = '#2B352A';
    ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch foil to reveal voucher code', rect.width / 2, rect.height / 2);

    cellsRef.current.fill(0);
  }, []);

  useEffect(() => {
    setCopied(false);
    if (!isRevealed) {
      paintFoil();
    }
  }, [offerId, isRevealed, paintFoil]);

  useEffect(() => {
    if (isRevealed) return;
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (!isRevealed) paintFoil();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [isRevealed, paintFoil]);

  const markScratch = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || isRevealed) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = canvas.width / Math.max(1, rect.width);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 30;

    ctx.beginPath();
    if (lastPointRef.current) {
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    lastPointRef.current = { x, y };

    // Fast coarse grid coverage tracking (zero GPU readback stalls)
    const col = Math.floor((x / rect.width) * GRID_COLS);
    const row = Math.floor((y / rect.height) * GRID_ROWS);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const c = col + dx;
        const r = row + dy;
        if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
          cellsRef.current[r * GRID_COLS + c] = 1;
        }
      }
    }

    let cleared = 0;
    for (let i = 0; i < TOTAL_CELLS; i++) {
      cleared += cellsRef.current[i];
    }
    if (cleared / TOTAL_CELLS >= 0.38) {
      isScratchingRef.current = false;
      lastPointRef.current = null;
      onReveal(offerId);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isRevealed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isScratchingRef.current = true;
    lastPointRef.current = null;
    markScratch(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isScratchingRef.current || isRevealed) return;
    markScratch(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    isScratchingRef.current = false;
    lastPointRef.current = null;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={isLight ? 'text-[#545A4F]' : 'text-[#D6DEC9]'}>
          {isRevealed ? 'Privilege code unlocked' : 'Scratch gold foil or reveal directly'}
        </span>
        {!isRevealed && (
          <button
            type="button"
            onClick={() => onReveal(offerId)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold underline-offset-4 hover:underline cursor-pointer whitespace-nowrap shrink-0 focus-ring ${
              isLight ? 'text-[#394638]' : 'text-[#EBD6A2]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reveal code</span>
          </button>
        )}
      </div>

      <div
        className={`relative h-[62px] w-full overflow-hidden rounded-xl border ${
          isLight
            ? 'border-[#394638]/20 bg-[#2C372B]'
            : 'border-[#E6D09A]/35 bg-[#121812]'
        }`}
      >
        {/* Underneath: Unlocked Exclusive Voucher Code + Copy Button */}
        <div className="flex h-full items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <span className="block text-[10px] tracking-[0.14em] uppercase text-[#E6D09A]">
              Atelier Code
            </span>
            <span className="font-mono text-base sm:text-lg font-bold tracking-[0.16em] text-[#FFFFFF] tabular-nums">
              {code}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!isRevealed}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#737B4C] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#858F57] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 focus-ring"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        {/* Interactive Brushed Champagne-Gold Foil Canvas Overlay */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={`Scratch gold foil to reveal voucher code for offer ${offerId}`}
          className={`absolute inset-0 h-full w-full touch-none transition-opacity duration-300 ${
            isRevealed
              ? 'pointer-events-none opacity-0'
              : 'cursor-crosshair opacity-100'
          }`}
        />
      </div>
    </div>
  );
};
