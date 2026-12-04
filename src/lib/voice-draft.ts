// Dictating a movement: what the AI is asked, and how its answer becomes a draft of the
// «Nuevo movimiento» form. The AI only proposes; the person checks the form and saves it.
// Nothing here trusts the answer: every account, category and date is checked against
// the person's own lists, and what does not fit is left empty and marked to review.

import type { AccountKind, TxKind } from "./finance";

/** The form fields a draft can ask the person to review. */
export const DRAFT_FIELDS = ["kind", "amount", "account", "source", "category", "date"] as const;
export type DraftField = (typeof DRAFT_FIELDS)[number];

export interface DraftAccount {
  id: string;
  name: string;
  kind: AccountKind;
  currency?: string | null;
}

export interface DraftContext {
  accounts: DraftAccount[];
  categories: string[];
  /** YYYY-MM-DD in Bogotá. */
  today: string;
  /** Whether transfers between one's own accounts exist yet (migration 0031). */
  transfers: boolean;
}

export interface TxDraft {
  kind: TxKind;
  /** In pesos; null when it was not said or was not in pesos. */
  amount: number | null;
  account: string | null;
  /** Where the money came from: payments and transfers only. */
  source: string | null;
  category: string | null;
  date: string;
  note: string;
  unsure: DraftField[];
}

/** What the person said (as the AI heard it) and the draft, or null when it was not a movement. */
export interface Dictation {
  heard: string;
  draft: TxDraft | null;
}

const KIND_NAME: Record<AccountKind, string> = { savings: "cuenta de ahorros", cash: "efectivo", credit_card: "tarjeta de crédito", loan: "préstamo" };
const WEEKDAY = new Intl.DateTimeFormat("es-CO", { weekday: "long", timeZone: "UTC" });

const holdsMoney = (kind: AccountKind) => kind === "savings" || kind === "cash";

/** The kinds a dictation may choose: transfers only once they exist and there are two accounts to move between. */
export function draftKinds(ctx: DraftContext): TxKind[] {
  const canTransfer = ctx.transfers && ctx.accounts.filter((a) => holdsMoney(a.kind)).length >= 2;
  return canTransfer ? ["expense", "income", "payment", "transfer"] : ["expense", "income", "payment"];
}

/** The instructions: how to read Colombian amounts and dates, and the person's accounts and categories (names only, never balances). */
export function draftInstructions(ctx: DraftContext): string {
  const accounts = ctx.accounts.map((a) => ({ id: a.id, nombre: a.name, tipo: KIND_NAME[a.kind] }));
  const transfer = draftKinds(ctx).includes("transfer");
  return `Conviertes lo que una persona dijo o escribió en un borrador de movimiento para Guaca, una app de finanzas personales de Colombia. No guardas nada: la persona revisa el borrador antes de guardarlo, así que nunca adivines; lo que no sea claro va vacío y en «unsure».

Campos:
- heard: lo que dijo, tal cual, en español (si es audio, la transcripción).
- understood: false si no describe un movimiento de plata (silencio, ruido, una pregunta, otra cosa).
- kind: "expense" (gasto o compra), "income" (le pagaron, le llegó plata), "payment" (abono o pago a una tarjeta de crédito o a un préstamo)${transfer ? ', "transfer" (pasó plata entre dos cuentas suyas de ahorros o efectivo)' : ""}. «Movimiento» o «registro» a secas no dice cuál: usa "expense" y pon "kind" en unsure.
- amount: número entero. «10 lucas», «10 mil» o «10.000» = 10000; «una luca» = 1000; «un palo» o «un millón» = 1000000; «1,2 millones» o «un palo dos» = 1200000; «mil quinientos» = 1500. null si no dijo cuánto.
- currency: "COP" salvo que diga dólares ("USD"), euros ("EUR") o dirhams ("AED").
- account: el id de la cuenta que nombró, de la lista de abajo; acepta nombres parecidos, el banco o un apodo. En un gasto es con qué pagó; en un ingreso, dónde llegó; en un pago, la tarjeta o el préstamo que pagó${transfer ? "; en un traslado, a dónde llegó" : ""}. null si no la nombró o si encajan dos.
- source: solo en un pago${transfer ? " o un traslado" : ""}: el id de la cuenta de donde salió la plata. null si no lo dijo.
- category: solo en un gasto: una de la lista de categorías. Elige la más cercana solo si el gasto encaja claro (gasolina = Transporte, almuerzo = Restaurantes); si no, null.
- date: AAAA-MM-DD. Hoy es ${ctx.today} (${WEEKDAY.format(new Date(`${ctx.today}T12:00:00Z`))}). «Ayer», «antier» o «el viernes» cuentan hacia atrás, nunca hacia adelante. null si no dijo cuándo.
- note: qué fue, en pocas palabras y sin repetir el monto ni la cuenta («Almuerzo con Ana»). "" si no dijo nada más.
- unsure: los campos que no dijo o que no son claros.

Cuentas: ${JSON.stringify(accounts)}
Categorías: ${JSON.stringify(ctx.categories)}`;
}

/** The shape the answer must have (Gemini's response schema): ids and categories only from the person's lists. */
export function draftSchema(ctx: DraftContext) {
  const nullableEnum = (values: string[]) => (values.length ? { type: "STRING", nullable: true, enum: values } : { type: "STRING", nullable: true });
  const ids = ctx.accounts.map((a) => a.id);
  const properties = {
    heard: { type: "STRING" },
    understood: { type: "BOOLEAN" },
    kind: { type: "STRING", enum: draftKinds(ctx) },
    amount: { type: "NUMBER", nullable: true },
    currency: { type: "STRING", enum: ["COP", "USD", "EUR", "AED"] },
    account: nullableEnum(ids),
    source: nullableEnum(ids),
    category: nullableEnum(ctx.categories),
    date: { type: "STRING", nullable: true },
    note: { type: "STRING" },
    unsure: { type: "ARRAY", items: { type: "STRING", enum: [...DRAFT_FIELDS] } },
  };
  return { type: "OBJECT", properties, required: Object.keys(properties), propertyOrdering: Object.keys(properties) };
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** A real calendar day, YYYY-MM-DD. */
function isDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function daysBefore(day: string, days: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** How far back a dictated date may go; older than this is more likely a mishearing. */
const OLDEST_DAYS = 400;
/** No movement is this big; larger is a mishearing. */
const MAX_AMOUNT = 100_000_000_000;

/** Turns the AI's answer into a draft that only points at the person's own accounts and categories. */
export function readDictation(raw: unknown, ctx: DraftContext): Dictation | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const heard = text(r.heard, 300);
  if (r.understood === false) return { heard, draft: null };

  const unsure = new Set<DraftField>((Array.isArray(r.unsure) ? r.unsure : []).filter((f): f is DraftField => (DRAFT_FIELDS as readonly unknown[]).includes(f)));
  const kinds = draftKinds(ctx);
  let kind: TxKind = "expense";
  if (typeof r.kind === "string" && (kinds as string[]).includes(r.kind)) kind = r.kind as TxKind;
  else unsure.add("kind");

  const byId = (id: unknown) => (typeof id === "string" ? ctx.accounts.find((a) => a.id === id) : undefined);
  // The same rules as the form: savings and cash take incomes and expenses, cards and loans
  // take expenses and payments, and a transfer goes between two of one's savings or cash.
  const fits = (a: DraftAccount) => (kind === "transfer" ? holdsMoney(a.kind) : holdsMoney(a.kind) ? kind === "income" || kind === "expense" : kind === "expense" || kind === "payment");
  const target = byId(r.account);
  const account = target && fits(target) ? target : null;
  if (!account) unsure.add("account");

  let source: string | null = null;
  if (kind === "payment" || kind === "transfer") {
    const from = byId(r.source);
    // Unsaid, the form offers the favourite account, so the person is asked to check it.
    if (from && holdsMoney(from.kind) && from.id !== account?.id) source = from.id;
    else unsure.add("source");
  }

  // Pesos only: an amount in another currency, or for an account kept in one, goes back to the person.
  const pesos = (r.currency ?? "COP") === "COP" && (!account?.currency || account.currency === "COP");
  let amount: number | null = null;
  if (typeof r.amount === "number" && Number.isFinite(r.amount) && r.amount > 0 && r.amount < MAX_AMOUNT && pesos) amount = Math.round(r.amount);
  if (amount === null) unsure.add("amount");

  let category: string | null = null;
  if (kind === "expense") {
    const said = text(r.category, 60).toLocaleLowerCase("es");
    category = ctx.categories.find((c) => c.toLocaleLowerCase("es") === said) ?? null;
    if (!category) unsure.add("category");
  }

  let date = ctx.today;
  const saidDate = text(r.date, 10);
  if (saidDate) {
    if (isDay(saidDate) && saidDate <= ctx.today && saidDate >= daysBefore(ctx.today, OLDEST_DAYS)) date = saidDate;
    else unsure.add("date");
  }

  // Only what applies to this kind of movement.
  if (kind !== "expense") unsure.delete("category");
  if (kind !== "payment" && kind !== "transfer") unsure.delete("source");

  return {
    heard,
    draft: {
      kind,
      amount,
      account: account?.id ?? null,
      source,
      category,
      date,
      note: text(r.note, 120),
      unsure: DRAFT_FIELDS.filter((f) => unsure.has(f)),
    },
  };
}

/** Gemini's answer text, without its internal "thought" parts. */
export function geminiAnswer(response: unknown): string {
  const parts = (response as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();
}
