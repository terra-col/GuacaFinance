import { useId } from "react";

/**
 * Guaca design kit · the logo (option 1, «franja ancha»): clay pot with gold mouth, neck and handles,
 * a wide gold band with the zigzag engraved, and a falling coin. Never stretched, recoloured or
 * given effects. Minimum 16 px alone, 80 px wide with the name.
 */
function Pot({ id }: { id: string }) {
  return (
    <>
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
      <circle cx="60" cy="22" r="12" fill={`url(#${id}o)`} />
      <circle cx="60" cy="22" r="7" fill="none" stroke="#b86a00" strokeWidth="2" />
      <path d="M27 62c-10 2-12 12-6 18M93 62c10 2 12 12 6 18" stroke="#d9981c" strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="36" y="40" width="48" height="9" rx="4.5" fill="#ffe08a" />
      <rect x="47" y="42.6" width="26" height="3.6" rx="1.8" fill="#5a3300" opacity="0.8" />
      <path d="M42 49h36l-4 8H46z" fill="#d9981c" />
      <path d="M46 57C22 60 16 82 24 97c7 13 65 13 72 0 8-15 2-37-22-40z" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`}>
        <rect x="10" y="69" width="100" height="18" fill={`url(#${id}t)`} />
        <path d="M14 82l6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8 6 8 6-8" stroke="#a3401c" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
      </g>
      <path d="M33 64c-4 6-5 14-3 21" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  );
}

/** The symbol alone. Decorative by default; pass `title` when it stands for the brand on its own. */
export function GuacaMark({ size = 34, title, className }: { size?: number; title?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <Pot id={id} />
    </svg>
  );
}

/** Symbol + «guaca» in Outfit 800. The symbol is 1.4 times the letter size. */
export function GuacaLogo({ fontSize = 24, className }: { fontSize?: number; className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: fontSize / 3 }} aria-label="Guaca" role="img">
      <GuacaMark size={Math.round(fontSize * 1.4)} />
      <span aria-hidden="true" style={{ fontFamily: "var(--g-font-display)", fontWeight: 800, fontSize, letterSpacing: "-0.02em", lineHeight: 1 }}>
        guaca
      </span>
    </span>
  );
}

/** The app icon: dark clay square with a gold glow, the symbol at 75 %. */
export function GuacaAppIcon({ size = 48, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a2a1d" />
          <stop offset="1" stopColor="#120d0b" />
        </linearGradient>
        <radialGradient id={`${id}gl`} cx="0.5" cy="0.25" r="0.5">
          <stop offset="0" stopColor="#ffcf5a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffcf5a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="120" rx="28" fill={`url(#${id}bg)`} />
      <rect width="120" height="120" rx="28" fill={`url(#${id}gl)`} />
      <g transform="translate(15 13) scale(0.75)">
        <Pot id={`${id}p`} />
      </g>
    </svg>
  );
}
