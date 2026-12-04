/**
 * Guaca design kit · icons. Line icons on a 24 grid (2 of margin), stroke 1.8 (2.1 on the open tab),
 * round caps and joins, no fill, currentColor. Never emoji. A category someone creates uses `tag`.
 *
 *   <svg viewBox="0 0 24 24" className="g-icon" aria-hidden="true"><path d={ICONS.cart} /></svg>
 */
export const ICONS = {
  // Sections and header
  home: "M4 13h6V4H4zm10 7h6V4h-6zM4 20h6v-4H4z",
  moves: "M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3",
  bills: "M4 5h16v15H4zM4 9h16M8 3v4m8-4v4m-7 7 2 2 4-4",
  debts: "M3 6l6 6 4-4 8 8M21 11v5h-5",
  goals: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  plus: "M12 5v14M5 12h14",
  // Categories
  cart: "M3 4h2l2.4 11h10.2L20 8H6.2M9.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM16.5 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  food: "M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17.5 21V3c-2.2 1.6-3.5 4.3-3.5 8h3.5",
  bus: "M6 4h12a2 2 0 0 1 2 2v11H4V6a2 2 0 0 1 2-2zM4 11h16M7 20v-3M17 20v-3",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5v7l6-3.5z",
  house: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5",
  health: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM8.5 12h2l1-2 1.5 4 1-2h1.5",
  coffee: "M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2.5M12 3.5v2.5",
  gift: "M4 9h16v4H4zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-6-4-6-1.5S10 9 12 9zM12 9c1.5-3.5 6-4 6-1.5S14 9 12 9z",
  salary: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  transfer: "M4 8h15l-3.5-3.5M20 16H5l3.5 3.5",
  card: "M4 6h16v12H4zM4 10h16",
  tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
  // Feedback
  check: "M5 12l5 5 9-10",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  alert: "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  // Dictating a movement: holding the «+» down.
  mic: "M12 3a3 3 0 0 0-3 3v5.5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6",
  close: "M6 6l12 12M18 6L6 18",
  chevronLeft: "M15 5l-7 7 7 7",
  chevronRight: "M9 5l7 7-7 7",
  // The arrow of a select (.g-select).
  chevronDown: "M5 9l7 7 7-7",
  arrowUp: "M12 19V5M5 12l7-7 7 7",
} as const;

export type IconName = keyof typeof ICONS;

export const ICON_STROKE = { base: 1.8, active: 2.1, size: 24 } as const;
