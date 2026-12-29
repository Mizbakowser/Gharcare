import { useEffect, useRef, useState } from 'react';

/**
 * Tracks task keys that just transitioned from unchecked -> checked,
 * keeping each key flagged for ~650ms so checkmark draw, ring ripple,
 * and row sweep animations run once per fresh completion.
 */
export function useJustCheckedKeys(
  checkedTasks: Record<string, boolean>,
  durationMs = 680
): Record<string, boolean> {
  const prevRef = useRef<Record<string, boolean>>(checkedTasks);
  const timersRef = useRef<Record<string, number>>({});
  const [justChecked, setJustChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const prev = prevRef.current;
    const newlyChecked: string[] = [];

    for (const [key, isNowChecked] of Object.entries(checkedTasks)) {
      if (isNowChecked && !prev[key]) {
        newlyChecked.push(key);
      }
    }

    prevRef.current = checkedTasks;

    if (newlyChecked.length === 0) return;

    setJustChecked((current) => {
      const next = { ...current };
      for (const key of newlyChecked) {
        next[key] = true;
      }
      return next;
    });

    for (const key of newlyChecked) {
      if (timersRef.current[key]) {
        window.clearTimeout(timersRef.current[key]);
      }
      timersRef.current[key] = window.setTimeout(() => {
        setJustChecked((current) => {
          if (!current[key]) return current;
          const next = { ...current };
          delete next[key];
          return next;
        });
        delete timersRef.current[key];
      }, durationMs);
    }
  }, [checkedTasks, durationMs]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of Object.values(timers)) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  return justChecked;
}

interface AnimatedCheckmarkProps {
  checked: boolean;
  justChecked?: boolean;
  shape?: 'circle' | 'rounded' | 'inline';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Tactile checkmark indicator with SVG stroke-draw, gentle spring pop,
 * and expanding success ring when freshly ticked off.
 */
export function AnimatedCheckmark({
  checked,
  justChecked = false,
  shape = 'circle',
  size = 'md',
  className = '',
}: AnimatedCheckmarkProps) {
  if (shape === 'inline') {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center ${className}`}
      >
        {justChecked && (
          <span className="dose-success-ring pointer-events-none absolute inset-[-4px] rounded-full border-2 border-white/80" />
        )}
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className={`h-3.5 w-3.5 ${justChecked ? 'dose-check-pop' : ''}`}
        >
          <path
            d="M4.2 10.5L8.1 14.3L15.8 6.2"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={
              justChecked ? 'dose-check-stroke-animate' : 'dose-check-stroke'
            }
          />
        </svg>
      </span>
    );
  }

  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-md';
  const boxSizeClass = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const iconSizeClass = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  return (
    <span
      aria-hidden="true"
      className={`relative flex ${boxSizeClass} shrink-0 items-center justify-center ${radiusClass} border-2 transition-all duration-250 ease-out ${
        checked
          ? 'border-[#0D9488] bg-[#0D9488] text-[#FFFFFF] shadow-[0_2px_8px_-2px_rgba(13,148,136,0.45)]'
          : 'border-[#CBD5E1] bg-[#FFFFFF] group-hover:border-[#0D9488] group-active:scale-95'
      } ${justChecked ? 'dose-check-pop' : ''} ${className}`}
    >
      {justChecked && (
        <span
          className={`dose-success-ring pointer-events-none absolute inset-[-2px] ${radiusClass} border-2 border-[#0D9488]`}
        />
      )}
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className={`${iconSizeClass} transition-opacity duration-150 ${
          checked ? 'opacity-100' : 'opacity-0 scale-75'
        }`}
      >
        <path
          d="M4.2 10.5L8.1 14.3L15.8 6.2"
          stroke="currentColor"
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={
            checked
              ? justChecked
                ? 'dose-check-stroke-animate'
                : 'dose-check-stroke'
              : ''
          }
        />
      </svg>
    </span>
  );
}
