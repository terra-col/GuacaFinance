import { useId } from "react";

/**
 * Guaca's signature move (manual · Movimiento 1): after saving a movement, a coin falls through the
 * slot of the pot, the pot sinks a little and bounces back. Plays once on mount; with reduced motion
 * the coin is simply gone and the pot stays still (see .coin-drop in globals.css).
 */
export function CoinDrop({ className = "size-8", loop = false }: { className?: string; /** Keep dropping coins (the splash, while the next screen loads). */ loop?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 -20 120 140" className={`coin-drop shrink-0 overflow-visible ${loop ? "coin-drop-loop" : ""} ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0b0" />
          <stop offset="0.5" stopColor="#ffc23a" />
          <stop offset="1" stopColor="#e08600" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8875a" />
          <stop offset="1" stopColor="#a3401c" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.45" stopColor="#ffc63f" />
          <stop offset="1" stopColor="#c47400" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d="M46 57C22 60 16 82 24 97c7 13 65 13 72 0 8-15 2-37-22-40z" />
        </clipPath>
      </defs>
      <g className="coin-drop-coin">
        <circle cx="60" cy="22" r="12" fill={`url(#${id}o)`} />
        <circle cx="60" cy="22" r="7" fill="none" stroke="#b86a00" strokeWidth="2" />
      </g>
      <g className="coin-drop-pot">
        <path d="M27 62c-10 2-12 12-6 18M93 62c10 2 12 12 6 18" stroke="#d9981c" strokeWidth="5" fill="none" strokeLinecap="round" />
        <rect x="36" y="40" width="48" height="9" rx="4.5" fill="#ffe08a" />
        <rect x="47" y="42.6" width="26" height="3.6" rx="1.8" fill="#5a3300" opacity="0.8" />
        <path d="M42 49h36l-4 8H46z" fill="#d9981c" />
        <path d="M46 57C22 60 16 82 24 97c7 13 65 13 72 0 8-15 2-37-22-40z" fill={`url(#${id}b)`} />
        <g clipPath={`url(#${id}c)`}>
          <rect x="10" y="69" width="100" height="18" fill={`url(#${id}t)`} />
          <path d="M14 82l6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8" stroke="#a3401c" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
