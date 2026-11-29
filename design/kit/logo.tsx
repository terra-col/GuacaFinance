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

/** The lowercase «g» of Outfit 800, outlined so it never depends on the font loading. */
const G_PATH =
  "M259 -222Q178 -222 115.5 -194.5Q53 -167 18 -117L123 -13Q148 -40 178 -55.5Q208 -71 251 -71Q303 -71 333.5 -45.5Q364 -20 364 28L364 155L392 261L367 366L367 489L538 489L538 34Q538 -44 501.5 -101.5Q465 -159 402 -190.5Q339 -222 259 -222ZM251 18Q183 18 130.5 49.5Q78 81 48 136Q18 191 18 259Q18 327 48 381Q78 435 130.5 467Q183 499 251 499Q297 499 335.5 482.5Q374 466 398 436.5Q422 407 428 368L428 149Q422 110 397.5 80.5Q373 51 335 34.5Q297 18 251 18ZM283 169Q311 169 331.5 181.5Q352 194 363 214.5Q374 235 374 259Q374 284 363 304Q352 324 332 336.5Q312 349 284 349Q257 349 236.5 336.5Q216 324 205 303.5Q194 283 194 259Q194 236 205 215.5Q216 195 236 182Q256 169 283 169Z";

/**
 * The app icon (home screen, favicon): the «g» monogram in cream on espresso, the gold coin as its
 * dot. Flat, three inks, no gradients or glow. The pot stays the logo inside the app.
 */
export function GuacaAppIcon({ size = 48, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect width="120" height="120" rx="28" fill="#1c1310" />
      <path transform="translate(32.3 83) scale(0.084 -0.084)" d={G_PATH} fill="#F6E7CF" />
      <circle cx="78" cy="27" r="9" fill="#F2B43A" />
    </svg>
  );
}
