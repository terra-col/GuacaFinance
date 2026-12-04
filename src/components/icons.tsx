import { ADJUSTMENT, type AccountKind, type Tx } from "@/lib/finance";

// One line-icon set for the whole app: same 24 px grid, rounded joins and
// stroke as the tab bar, so accounts, categories and actions read as a family.
const PATHS = {
  bank: "M3 10h18M5 10v7m4.67-7v7m4.66-7v7M19 10v7M3 20h18M12 3.5l8.5 4.5h-17z",
  cash: "M3 6.5h18v11H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6.5 9.5v.01M17.5 14.5v.01",
  card: "M3 5.5h18v13H3zM3 10h18M7 15h4",
  loan: "M6.5 3h8l4 4v14h-12zM14.5 3v4h4M9.5 11.5h5M9.5 15.5h3",
  plus: "M12 5v14M5 12h14",
  trash: "M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  close: "M6 6l12 12M18 6 6 18",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z",
  leisure: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2.5M14 14.5V17",
  groceries: "M3 4h2.2l2.3 10.5h10.7L20.5 8H6.3M9.5 19.5v.01M17 19.5v.01",
  food: "M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.2 1.4-3.2 4.2-3.2 7.5H17",
  transport: "M5 16.5V11l2-5h10l2 5v5.5M3.5 16.5h17V19h-17zM7 11h10M7 19v1.5M17 19v1.5",
  home: "M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20",
  health: "M20.5 8.8c0 5.2-8.5 11-8.5 11s-8.5-5.8-8.5-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.5 2.6zM7.5 12h2.5l1.3-2.5 1.9 5 1.3-2.5h2",
  subscriptions: "M3.5 5.5h17v11h-17zM10.5 8.5v5l4-2.5zM8 20h8",
  bills: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3",
  interest: "M18.5 5.5l-13 13M7.5 9.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  other: "M12 3.5l1.9 4.6L18.5 9.5l-4.6 1.4L12 15.5l-1.9-4.6L5.5 9.5l4.6-1.4zM18.5 15.5l.8 1.9 1.7.6-1.7.6-.8 1.9-.8-1.9-1.7-.6 1.7-.6z",
  income: "M12 3.5v11m0 0-4-4m4 4 4-4M4 16.5v4h16v-4",
  payment: "M12 20.5v-11m0 0-4 4m4-4 4 4M4 3.5h16",
  adjust: "M4 7h10m4 0h2M4 17h2m4 0h10M16 5v4M8 15v4",
  // Two arrows passing each other: money between one's own accounts.
  transfer: "M4 8h14m0 0-3.5-3.5M18 8l-3.5 3.5M20 16H6m0 0 3.5-3.5M6 16l3.5 3.5",
  // Goals: what the person is saving for.
  sofa: "M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3zM6 18v2M18 18v2",
  phone: "M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2",
  plane: "M10.5 13.5 3 11l1.5-1.5 7.5 1 4-4.5a2 2 0 0 1 3 3l-4.5 4 1 7.5-1.5 1.5-2.5-7.5-3 2.5v2.5l-1.5 1-1-3-3-1 1-1.5h2.5z",
  motorbike: "M5.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18.5 18.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5.5 15.5h5l3-5h3l2 5M13 6.5h2.5l1 4M8 10.5h4",
  cap: "M2.5 9 12 4.5 21.5 9 12 13.5zM6.5 11v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3V11M21.5 9v5",
  gift: "M4 9h16v4H4zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-6-4-6-1.5S10 9 12 9zM12 9c1.5-3.5 6-4 6-1.5S14 9 12 9z",
  ring: "M12 21a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM9.5 8 8 5l2-2h4l2 2-1.5 3",
  pet: "M12 20c-3 0-5-1.6-5-3.5S9 12 12 12s5 2.6 5 4.5-2 3.5-5 3.5zM6 11.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM18 11.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM9.5 8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM14.5 8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z",
  buoy: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6",
  check: "M5 12l5 5 9-10",
  alert: "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  // Dictating a movement.
  mic: "M12 3a3 3 0 0 0-3 3v5.5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5v7l6-3.5z",
  chevron: "M9 6l6 6-6 6",
  // A check in a circle: everything paid, a goal reached.
  done: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16 9.5",
  palette:
    "M12 3.5a8.5 8.5 0 1 0 0 17c1.1 0 1.7-.8 1.7-1.6 0-1.1-.9-1.5-.9-2.5 0-.9.7-1.5 1.6-1.5h2.2a3.9 3.9 0 0 0 3.9-3.9C20.5 6.8 16.7 3.5 12 3.5zM7.5 12.5v.01M9 8.5v.01M13 7v.01M16.5 9.5v.01",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5", strokeWidth = 1.8 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const KIND_ICON: Record<AccountKind, IconName> = { savings: "bank", cash: "cash", credit_card: "card", loan: "loan" };

const CATEGORY: Record<string, IconName> = {
  ocio: "leisure",
  mercado: "groceries",
  restaurantes: "food",
  transporte: "transport",
  hogar: "home",
  salud: "health",
  suscripciones: "subscriptions",
  recibos: "bills",
  "intereses y cargos": "interest",
  otros: "other",
};

/**
 * Goals keep the code they were saved with (an emoji, from before the line icons): it is only a key,
 * drawn as one of the app's icons. Pick from GOAL_ICONS; anything unknown shows the target.
 */
export const GOAL_ICONS = [
  { code: "🎯", icon: "target", label: "Meta" },
  { code: "🛋️", icon: "sofa", label: "Muebles" },
  { code: "📱", icon: "phone", label: "Celular" },
  { code: "✈️", icon: "plane", label: "Viaje" },
  { code: "🏍️", icon: "motorbike", label: "Moto" },
  { code: "🚗", icon: "transport", label: "Carro" },
  { code: "🏠", icon: "home", label: "Casa" },
  { code: "🎓", icon: "cap", label: "Estudio" },
  { code: "🎁", icon: "gift", label: "Regalo" },
  { code: "💍", icon: "ring", label: "Anillo" },
  { code: "🐶", icon: "pet", label: "Mascota" },
  { code: "🛟", icon: "buoy", label: "Ahorro de emergencia" },
] as const satisfies readonly { code: string; icon: IconName; label: string }[];

export const GOAL_DEFAULT = "🎯";
export const PAYOFF_CODE = "💳";

export function goalIconName(code: string | null | undefined, save: boolean): IconName {
  if (!save) return "card";
  return GOAL_ICONS.find((g) => g.code === code)?.icon ?? "target";
}

/** The icon for a movement: its kind for income and debt payments, its category for spending. */
export function txIconName(tx: Pick<Tx, "kind" | "category">): IconName {
  if (tx.category === ADJUSTMENT) return "adjust";
  if (tx.kind === "income") return "income";
  if (tx.kind === "payment") return "payment";
  if (tx.kind === "transfer") return "transfer";
  return CATEGORY[(tx.category ?? "").toLowerCase()] ?? "other";
}
