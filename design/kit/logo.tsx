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

/** «guaca» in Outfit 800 (tracking -0.02em), outlined so it never depends on the font loading. */
const WORD_PATH =
  "M259 -222Q178 -222 115.5 -194.5Q53 -167 18 -117L123 -13Q148 -40 178 -55.5Q208 -71 251 -71Q303 -71 333.5 -45.5Q364 -20 364 28L364 155L392 261L367 366L367 489L538 489L538 34Q538 -44 501.5 -101.5Q465 -159 402 -190.5Q339 -222 259 -222ZM251 18Q183 18 130.5 49.5Q78 81 48 136Q18 191 18 259Q18 327 48 381Q78 435 130.5 467Q183 499 251 499Q297 499 335.5 482.5Q374 466 398 436.5Q422 407 428 368L428 149Q422 110 397.5 80.5Q373 51 335 34.5Q297 18 251 18ZM283 169Q311 169 331.5 181.5Q352 194 363 214.5Q374 235 374 259Q374 284 363 304Q352 324 332 336.5Q312 349 284 349Q257 349 236.5 336.5Q216 324 205 303.5Q194 283 194 259Q194 236 205 215.5Q216 195 236 182Q256 169 283 169ZM843 -11Q774 -11 720.5 16.5Q667 44 636.5 93.5Q606 143 606 206L606 489L780 489L780 206Q780 186 788 171Q796 156 810 148Q824 140 843 140Q871 140 888.5 158Q906 176 906 206L906 489L1080 489L1080 206Q1080 142 1050 93Q1020 44 966.5 16.5Q913 -11 843 -11ZM1353 -10Q1285 -10 1232 23Q1179 56 1149 113.5Q1119 171 1119 244Q1119 318 1149 376Q1179 434 1232 466.5Q1285 499 1353 499Q1399 499 1437 482.5Q1475 466 1499.5 436Q1524 406 1529 368L1529 122Q1524 83 1499.5 53.5Q1475 24 1437 7Q1399 -10 1353 -10ZM1390 145Q1433 145 1459.5 173Q1486 201 1486 245Q1486 274 1474 296Q1462 318 1440.5 331Q1419 344 1391 344Q1363 344 1341.5 331Q1320 318 1307.5 295.5Q1295 273 1295 245Q1295 216 1307 193.5Q1319 171 1341 158Q1363 145 1390 145ZM1479 0L1479 131L1504 251L1479 369L1479 489L1650 489L1650 0ZM1974 -11Q1896 -11 1833.5 22Q1771 55 1735 113Q1699 171 1699 244Q1699 318 1735.5 376Q1772 434 1834.5 467.5Q1897 501 1976 501Q2033 501 2080 482Q2127 463 2166 425L2056 315Q2041 330 2021.5 337.5Q2002 345 1976 345Q1948 345 1925.5 332.5Q1903 320 1889.5 298Q1876 276 1876 245Q1876 215 1889.5 192.5Q1903 170 1925.5 157Q1948 144 1976 144Q2004 144 2024 153Q2044 162 2059 179L2170 69Q2129 29 2081.5 9Q2034 -11 1974 -11ZM2404 -10Q2336 -10 2283 23Q2230 56 2200 113.5Q2170 171 2170 244Q2170 318 2200 376Q2230 434 2283 466.5Q2336 499 2404 499Q2450 499 2488 482.5Q2526 466 2550.5 436Q2575 406 2580 368L2580 122Q2575 83 2550.5 53.5Q2526 24 2488 7Q2450 -10 2404 -10ZM2441 145Q2484 145 2510.5 173Q2537 201 2537 245Q2537 274 2525 296Q2513 318 2491.5 331Q2470 344 2442 344Q2414 344 2392.5 331Q2371 318 2358.5 295.5Q2346 273 2346 245Q2346 216 2358 193.5Q2370 171 2392 158Q2414 145 2441 145ZM2530 0L2530 131L2555 251L2530 369L2530 489L2701 489L2701 0Z";

/**
 * The app icon (home screen): «guaca» in café on crema with the gold coin falling over the «g». Flat,
 * three inks, no gradients or glow. The pot stays the logo inside the app and is the browser favicon,
 * because the word can't be read at 16 px.
 */
export function GuacaAppIcon({ size = 48, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect width="120" height="120" rx="28" fill="#F7F1EA" />
      <circle cx="22" cy="45" r="7" fill="#F2B33D" />
      <circle cx="22" cy="45" r="4" fill="none" stroke="#F7F1EA" strokeWidth="1.6" />
      <path transform="translate(12 73) scale(0.034884 -0.034884)" d={WORD_PATH} fill="#2A1710" />
    </svg>
  );
}
