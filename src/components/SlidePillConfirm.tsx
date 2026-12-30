import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Pill, RotateCcw } from 'lucide-react';

interface SlidePillConfirmProps {
  label?: string;
  confirmedLabel?: string;
  confirmed?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  onUndo?: () => void;
  compact?: boolean;
}

const THUMB_WIDTH_DEFAULT = 72;
const THUMB_WIDTH_COMPACT = 60;
const TRACK_PADDING = 6;
const CONFIRM_THRESHOLD = 0.72;

export function SlidePillConfirm({
  label = 'Slide pill to mark taken',
  confirmedLabel = 'Dose marked taken',
  confirmed = false,
  disabled = false,
  onConfirm,
  onUndo,
  compact = false,
}: SlidePillConfirmProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startOffsetRef = useRef(0);

  const thumbWidth = compact ? THUMB_WIDTH_COMPACT : THUMB_WIDTH_DEFAULT;
  const [maxTravel, setMaxTravel] = useState(200);
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const measureTrack = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const width = el.getBoundingClientRect().width;
    const nextMax = Math.max(40, width - thumbWidth - TRACK_PADDING * 2);
    setMaxTravel(nextMax);
  }, [thumbWidth]);

  useEffect(() => {
    measureTrack();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureTrack);
      return () => window.removeEventListener('resize', measureTrack);
    }
    const observer = new ResizeObserver(() => measureTrack());
    observer.observe(el);
    return () => observer.disconnect();
  }, [measureTrack]);

  // Reset thumb position whenever confirmed toggles back to false
  useEffect(() => {
    if (!confirmed && !isDragging) {
      setOffsetX(0);
    }
  }, [confirmed, isDragging]);

  const progress = confirmed
    ? 1
    : maxTravel > 0
      ? Math.min(1, Math.max(0, offsetX / maxTravel))
      : 0;

  const commitConfirm = useCallback(() => {
    setOffsetX(maxTravel);
    setIsDragging(false);
    pointerIdRef.current = null;
    onConfirm();
  }, [maxTravel, onConfirm]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || confirmed) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    measureTrack();
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    startOffsetRef.current = offsetX;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events where capture is unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;
    const deltaX = e.clientX - startXRef.current;
    const clamped = Math.min(maxTravel, Math.max(0, startOffsetRef.current + deltaX));
    setOffsetX(clamped);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerIdRef.current !== e.pointerId) return;
    const deltaX = e.clientX - startXRef.current;
    const finalOffset = Math.min(maxTravel, Math.max(0, startOffsetRef.current + deltaX));
    const ratio = maxTravel > 0 ? finalOffset / maxTravel : 0;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    pointerIdRef.current = null;

    if (ratio >= CONFIRM_THRESHOLD) {
      commitConfirm();
    } else {
      setIsDragging(false);
      setOffsetX(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || confirmed) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      e.preventDefault();
      commitConfirm();
    }
  };

  if (confirmed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`relative flex w-full items-center justify-between gap-2 rounded-full border border-[#0D9488] bg-[#0D9488] px-4 text-[#FFFFFF] shadow-[0_6px_18px_-8px_rgba(13,148,136,0.45)] transition-colors duration-200 ${
          compact ? 'min-h-[48px]' : 'min-h-[58px]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full bg-[#FFFFFF] text-[#0D9488] ${
              compact ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          <span className="truncate text-sm sm:text-base font-semibold">
            {confirmedLabel}
          </span>
        </div>

        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-white/30 bg-white/15 px-3 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-white/25 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
        )}
      </div>
    );
  }

  const thumbX = isDragging ? offsetX : 0;
  const fillWidthPx = thumbWidth + thumbX + TRACK_PADDING;
  const labelOpacity = Math.max(0, 1 - progress * 1.65);

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      aria-valuetext={progress >= CONFIRM_THRESHOLD ? 'Release to mark taken' : label}
      aria-disabled={disabled}
      onKeyDown={handleKeyDown}
      className={`relative select-none touch-none overflow-hidden rounded-full border border-[#DCEAE6] bg-[#EBF5F2] shadow-inner transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E6E] ${
        compact ? 'h-[48px]' : 'h-[58px]'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      {/* Progressive Emerald Fill Behind the Pill */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 rounded-full bg-[#0D6E6E] ${
          isDragging ? '' : 'transition-[width] duration-300 ease-out'
        }`}
        style={{
          width: `${progress > 0.01 ? fillWidthPx : 0}px`,
          opacity: progress > 0.01 ? 0.16 + progress * 0.84 : 0,
        }}
      />

      {/* Centered Prompt Label + Directional Chevrons */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 pl-16 pr-5 transition-opacity duration-150"
        style={{ opacity: labelOpacity }}
      >
        <span
          className={`truncate font-semibold tracking-tight text-[#1E293B] ${
            compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-[15px]'
          }`}
        >
          {label}
        </span>
        <span className="inline-flex items-center text-[#B45309] shrink-0 slide-pill-chevrons">
          <ChevronRight className="h-4 w-4 -mr-2 opacity-45" strokeWidth={2.4} />
          <ChevronRight className="h-4 w-4 -mr-2 opacity-75" strokeWidth={2.4} />
          <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
        </span>
      </div>

      {/* Release Prompt Once Past Threshold */}
      {progress >= CONFIRM_THRESHOLD && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center pr-16 pl-5 text-sm font-semibold text-[#FFFFFF]"
        >
          Release to confirm
        </div>
      )}

      {/* Draggable Two-Tone Capsule Pill Thumb */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`absolute top-1.5 left-1.5 flex items-center justify-center rounded-full bg-[#0D6E6E] text-[#FFFFFF] shadow-[0_4px_14px_rgba(13,110,110,0.32)] ring-1 ring-[#128484] cursor-grab active:cursor-grabbing ${
          compact ? 'h-[36px] w-[60px]' : 'h-[46px] w-[72px]'
        } ${isDragging ? 'scale-[1.02]' : 'transition-transform duration-300 ease-out hover:bg-[#095555]'}`}
        style={{
          transform: `translate3d(${thumbX}px, 0, 0)`,
        }}
      >
        {/* Two-tone capsule accent split */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 rounded-r-full bg-[#128484]/75 border-l border-[#5EEAD4]/60"
        />
        <span className="relative z-10 flex items-center gap-1">
          <Pill
            className={`text-[#5EEAD4] ${compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'}`}
            strokeWidth={2.3}
            aria-hidden="true"
          />
          <ChevronRight
            className={`text-[#FFFFFF]/90 ${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'}`}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </span>
      </div>
    </div>
  );
}
