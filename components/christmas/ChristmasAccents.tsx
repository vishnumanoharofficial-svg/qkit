'use client';

import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/**
 * Tiny crisp SVG Santa hat for logo and property card corners.
 * Designed to stay lightweight and sharp across retina mobile & desktop displays.
 */
export function SantaHatIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('pointer-events-none select-none drop-shadow-sm', className)}
    >
      {/* Red cap */}
      <path
        d="M5 20C6 10 13 4 23 5C27 5.5 30.5 8 32 11.5C29 10.5 26 11.5 25 14C23.5 17 24.5 19.5 24.5 20H5Z"
        fill="#DC2626"
      />
      {/* Subtle shading on hat fold */}
      <path
        d="M23 5C27 5.5 30.5 8 32 11.5C29 10.5 26 11.5 25 14C23 11 21 8.5 18 7C20 5.6 21.5 4.8 23 5Z"
        fill="#B91C1C"
        opacity="0.65"
      />
      {/* Fluffy white trim */}
      <rect x="3" y="18.5" width="23" height="6" rx="3" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.75" />
      {/* Fluffy white pom-pom */}
      <circle cx="32" cy="12" r="3.4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.75" />
    </svg>
  );
}

interface FlakeConfig {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  drift: string;
  desktopOnly?: boolean;
}

const SNOWFLAKES: FlakeConfig[] = [
  { left: '4%',  size: 5, duration: '12s', delay: '-2s',  opacity: 0.65, drift: '16px' },
  { left: '9%',  size: 3, duration: '16s', delay: '-8s',  opacity: 0.45, drift: '-14px', desktopOnly: true },
  { left: '14%', size: 6, duration: '14s', delay: '-5s',  opacity: 0.7,  drift: '22px' },
  { left: '19%', size: 4, duration: '18s', delay: '-11s', opacity: 0.5,  drift: '-18px', desktopOnly: true },
  { left: '24%', size: 5, duration: '13s', delay: '-1s',  opacity: 0.6,  drift: '14px' },
  { left: '30%', size: 3, duration: '15s', delay: '-9s',  opacity: 0.4,  drift: '20px',  desktopOnly: true },
  { left: '35%', size: 6, duration: '17s', delay: '-4s',  opacity: 0.65, drift: '-22px' },
  { left: '41%', size: 4, duration: '11s', delay: '-6s',  opacity: 0.55, drift: '12px',  desktopOnly: true },
  { left: '46%', size: 5, duration: '15s', delay: '-12s', opacity: 0.6,  drift: '-16px' },
  { left: '52%', size: 3, duration: '19s', delay: '-3s',  opacity: 0.45, drift: '18px',  desktopOnly: true },
  { left: '58%', size: 6, duration: '13s', delay: '-7s',  opacity: 0.7,  drift: '-20px' },
  { left: '63%', size: 4, duration: '16s', delay: '-14s', opacity: 0.5,  drift: '15px',  desktopOnly: true },
  { left: '69%', size: 5, duration: '12s', delay: '-2s',  opacity: 0.65, drift: '-14px' },
  { left: '74%', size: 3, duration: '17s', delay: '-10s', opacity: 0.45, drift: '20px',  desktopOnly: true },
  { left: '79%', size: 6, duration: '14s', delay: '-6s',  opacity: 0.65, drift: '-18px' },
  { left: '84%', size: 4, duration: '15s', delay: '-1s',  opacity: 0.55, drift: '16px',  desktopOnly: true },
  { left: '89%', size: 5, duration: '13s', delay: '-9s',  opacity: 0.6,  drift: '-22px' },
  { left: '94%', size: 4, duration: '16s', delay: '-4s',  opacity: 0.55, drift: '14px' },
  { left: '97%', size: 3, duration: '18s', delay: '-13s', opacity: 0.45, drift: '-12px', desktopOnly: true },
];

/**
 * Gentle pure-CSS snowfall overlay for the Home page.
 * Renders fewer particles on mobile (< 640px) and never intercepts pointer events.
 */
export function SnowflakeOverlay() {
  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {SNOWFLAKES.map((flake, idx) => {
        const style = {
          left: flake.left,
          top: '-12px',
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          '--flake-opacity': flake.opacity,
          '--flake-drift': flake.drift,
        } as CSSProperties;

        return (
          <span
            key={idx}
            style={style}
            className={cn(
              'qkit-snowflake absolute rounded-full bg-white/90 ring-1 ring-sky-200/60 shadow-[0_0_6px_rgba(59,130,246,0.28)]',
              flake.desktopOnly && 'hidden sm:block'
            )}
          />
        );
      })}
    </div>
  );
}
