// Dictating a movement: what the AI is asked, and how its answer becomes a draft of the
// «Nuevo movimiento» form. The AI only proposes; the person checks the form and saves it.
// Nothing here trusts the answer: every account, category and date is checked against
// the person's own lists, and what does not fit is left empty and marked to review.

import type { AccountKind, ChecklistItem, TxKind } from "./finance";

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
  /** The fixed bills and scheduled incomes still running: a dictation can tick one («pagué el arriendo», «me llegó el salario»). */
  recurring?: DraftRecurring[];
}

export interface DraftRecurring {
  /** A fixed bill, or a scheduled income. */
  type: "bill" | "income";
  id: string;
  name: string;
  /** Its usual value in pesos; null when it varies or is in another currency. */
  expected: number | null;
  /** A bill that is the instalment of this card or loan: then it is paid from savings or cash. */
  pays?: string | null;
}

/** The fields of a dictated fixed bill or income the person may have to review. */
export const RECURRING_FIELDS = ["amount", "account", "date"] as const;
export type RecurringField = (typeof RECURRING_FIELDS)[number];

/** A dictated fixed bill paid or scheduled income received: Pagos's «Marcar pagado» or «Marcar recibido» opens with it. */
export interface RecurringDraft {
  type: "bill" | "income";
  id: string;
  /** In pesos; null when not said (the form offers the usual value). */
  amount: number | null;
  /** What a bill was paid with, or where an income arrived. */
  account: string | null;
  date: string;
  unsure: RecurringField[];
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

/** A dictated fixed bill or income with the row of Pagos it ticks: this month's, or the next one's when this one is done. */
export interface RecurringTick {
  draft: RecurringDraft;
  item: ChecklistItem;
  /** YYYY-MM of the list it ticks. */
  month: string;
}

/**
 * What the person said (as the AI heard it) and the draft, or null when it was not a movement.
 * A fixed bill they paid or a scheduled income that arrived comes as `recurring` instead, with `draft` null.
 */
export interface Dictation {
  heard: string;
  draft: TxDraft | null;
  recurring?: RecurringDraft;
}

const KIND_NAME: Record<AccountKind, string> = { savings: "cuenta de ahorros", cash: "efectivo", credit_card: "tarjeta de crédito", loan: "préstamo" };
const WEEKDAY = new Intl.DateTimeFormat("es-CO", { weekday: "long", timeZone: "UTC" });

const holdsMoney = (kind: AccountKind) => kind === "savings" || kind === "cash";

/** The kinds a dictation may choose: transfers only once they exist and there are two accounts to move between. */
export function draftKinds(ctx: DraftContext): TxKind[] {
  const canTransfer = ctx.transfers && ctx.accounts.filter((a) => holdsMoney(a.kind)).length >= 2;
  return canTransfer ? ["expense", "income", "payment", "transfer"] : ["expense", "income", "payment"];
}

const recurringOf = (ctx: DraftContext, type: DraftRecurring["type"]) => (ctx.recurring ?? []).filter((r) => r.type === type);

/** What the AI may answer in `kind`: the movement kinds, plus «bill» and «scheduled» when there are fixed bills or incomes to tick. */
const answerKinds = (ctx: DraftContext): string[] => [
  ...draftKinds(ctx),
  ...(recurringOf(ctx, "bill").length ? ["bill"] : []),
  ...(recurringOf(ctx, "income").length ? ["scheduled"] : []),
];

/** The instructions: how to read Colombian amounts and dates, and the person's accounts, categories and fixed bills (names only, never balances). */
export function draftInstructions(ctx: DraftContext): string {
  const accounts = ctx.accounts.map((a) => ({ id: a.id, nombre: a.name, tipo: KIND_NAME[a.kind] }));
  const transfer = draftKinds(ctx).includes("transfer");
  const nameOf = (id: string) => ctx.accounts.find((a) => a.id === id)?.name;
  const listed = (type: DraftRecurring["type"]) =>
    recurringOf(ctx, type).map((b) => ({ id: b.id, nombre: b.name, ...(b.expected ? { valor: b.expected } : {}), ...(b.pays && nameOf(b.pays) ? { cuota_de: nameOf(b.pays) } : {}) }));
  const bills = listed("bill");
  const incomes = listed("income");
  const bill = bills.length > 0;
  const scheduled = incomes.length > 0;
  return `Conviertes lo que una persona dijo o escribió en un borrador de movimiento para Guaca, una app de finanzas personales de Colombia. No guardas nada: la persona revisa el borrador antes de guardarlo, así que nunca adivines; lo que no sea claro va vacío y en «unsure».

Campos:
- heard: lo que dijo, tal cual, en español (si es audio, la transcripción). Suele empezar con una orden como «registra», «anota», «pagué», «gasté» o «me llegó»: si un sonido se parece a una de esas, escribe esa palabra.
- understood: false si no describe un movimiento de plata (silencio, ruido, una pregunta, otra cosa).
- kind: "expense" (gasto o compra), "income" (le pagaron, le llegó plata), "payment" (abono o pago a una tarjeta de crédito o a un préstamo)${transfer ? ', "transfer" (pasó plata entre dos cuentas suyas de ahorros o efectivo)' : ""}${bill ? ', "bill" (pagó uno de sus pagos fijos de la lista de abajo: «pagué el arriendo», «ya pagué la luz», «pago fijo del gimnasio»; también la cuota de una tarjeta o un préstamo que esté en esa lista)' : ""}${scheduled ? ', "scheduled" (le llegó uno de sus ingresos fijos de la lista de abajo: «me llegó el salario», «ya me pagaron el arriendo del apartamento»)' : ""}. «Movimiento» o «registro» a secas no dice cuál: usa "expense" y pon "kind" en unsure.${bill || scheduled ? `\n- recurring: solo si kind es ${[bill && '"bill"', scheduled && '"scheduled"'].filter(Boolean).join(" o ")}: el id del ${bill && scheduled ? "pago fijo o ingreso fijo" : bill ? "pago fijo" : "ingreso fijo"} que nombró; acepta nombres parecidos. null si encajan dos o ninguno. Si nombra uno de esos, prefiérelo a "expense"${scheduled ? ' o "income"' : ""}.` : ""}
- amount: número entero. «10 lucas», «10 mil» o «10.000» = 10000; «una luca» = 1000; «un palo» o «un millón» = 1000000; «1,2 millones» o «un palo dos» = 1200000; «mil quinientos» = 1500. null si no dijo cuánto.
- currency: "COP" salvo que diga dólares ("USD"), euros ("EUR") o dirhams ("AED").
- account: el id de la cuenta que nombró, de la lista de abajo; acepta nombres parecidos, el banco o un apodo. En un gasto${bill ? " o un pago fijo" : ""} es con qué pagó (en la cuota de una tarjeta o un préstamo, la cuenta de donde salió); en un ingreso${scheduled ? " o un ingreso fijo" : ""}, dónde llegó; en un pago, la tarjeta o el préstamo que pagó${transfer ? "; en un traslado, a dónde llegó" : ""}. null si no la nombró o si encajan dos.
- source: solo en un pago${transfer ? " o un traslado" : ""}: el id de la cuenta de donde salió la plata. null si no lo dijo.
- category: solo en un gasto: una de la lista de categorías. Elige la más cercana solo si el gasto encaja claro (gasolina = Transporte, almuerzo = Restaurantes); si no, null.
- date: AAAA-MM-DD. Hoy es ${ctx.today} (${WEEKDAY.format(new Date(`${ctx.today}T12:00:00Z`))}). «Ayer», «antier» o «el viernes» cuentan hacia atrás, nunca hacia adelante. null si no dijo cuándo.
- note: qué fue, en pocas palabras y sin repetir el monto ni la cuenta («Almuerzo con Ana»). "" si no dijo nada más.
- unsure: los campos que no dijo o que no son claros.

Cuentas: ${JSON.stringify(accounts)}
Categorías: ${JSON.stringify(ctx.categories)}${bill ? `\nPagos fijos: ${JSON.stringify(bills)}` : ""}${scheduled ? `\nIngresos fijos: ${JSON.stringify(incomes)}` : ""}`;
}

/** The shape the answer must have (Gemini's response schema): ids and categories only from the person's lists. */
export function draftSchema(ctx: DraftContext) {
  const nullableEnum = (values: string[]) => (values.length ? { type: "STRING", nullable: true, enum: values } : { type: "STRING", nullable: true });
  const ids = ctx.accounts.map((a) => a.id);
  const properties = {
    heard: { type: "STRING" },
    understood: { type: "BOOLEAN" },
    kind: { type: "STRING", enum: answerKinds(ctx) },
    ...(ctx.recurring?.length ? { recurring: nullableEnum(ctx.recurring.map((b) => b.id)) } : {}),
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

  const said = Array.isArray(r.unsure) ? r.unsure : [];
  const type = r.kind === "bill" ? "bill" : r.kind === "scheduled" ? "income" : null;
  const ticked = type ? recurringOf(ctx, type).find((b) => b.id === r.recurring) : undefined;
  if (ticked) return { heard, draft: null, recurring: readRecurring(r, ticked, said, ctx) };

  const unsure = new Set<DraftField>(said.filter((f): f is DraftField => (DRAFT_FIELDS as readonly unknown[]).includes(f)));
  const kinds = draftKinds(ctx);
  // A fixed income with none clear is an income; a fixed bill, an expense with the kind to review.
  let kind: TxKind = "expense";
  if (typeof r.kind === "string" && (kinds as string[]).includes(r.kind)) kind = r.kind as TxKind;
  else if (r.kind === "scheduled") kind = "income";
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
  const amount = readAmount(r, pesos);
  if (amount === null) unsure.add("amount");

  let category: string | null = null;
  if (kind === "expense") {
    const said = text(r.category, 60).toLocaleLowerCase("es");
    category = ctx.categories.find((c) => c.toLocaleLowerCase("es") === said) ?? null;
    if (!category) unsure.add("category");
  }

  const date = readDate(r.date, ctx.today, daysBefore(ctx.today, OLDEST_DAYS));
  if (!date) unsure.add("date");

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
      date: date ?? ctx.today,
      note: text(r.note, 120),
      unsure: DRAFT_FIELDS.filter((f) => unsure.has(f)),
    },
  };
}

/** The said date when it is a real day in range, today when none was said, null when it does not fit. */
function readDate(value: unknown, today: string, oldest: string): string | null {
  const said = text(value, 10);
  if (!said) return today;
  return isDay(said) && said <= today && said >= oldest ? said : null;
}

/** A pesos amount that can be a payment, or null. */
function readAmount(r: Record<string, unknown>, pesos: boolean): number | null {
  return typeof r.amount === "number" && Number.isFinite(r.amount) && r.amount > 0 && r.amount < MAX_AMOUNT && pesos ? Math.round(r.amount) : null;
}

/**
 * A dictated fixed bill or income, as Pagos takes it: a bill paid with a card or an account (an
 * instalment, from savings or cash), an income arrived at savings or cash; this month or the next.
 */
function readRecurring(r: Record<string, unknown>, item: DraftRecurring, said: unknown[], ctx: DraftContext): RecurringDraft {
  const unsure = new Set<RecurringField>(said.filter((f): f is RecurringField => (RECURRING_FIELDS as readonly unknown[]).includes(f)));
  const from = typeof r.account === "string" ? ctx.accounts.find((a) => a.id === r.account) : undefined;
  const account = from && (item.type === "income" || item.pays ? holdsMoney(from.kind) : from.kind !== "loan") ? from : null;
  if (account) unsure.delete("account");
  else unsure.add("account");

  const amount = readAmount(r, (r.currency ?? "COP") === "COP" && (!account?.currency || account.currency === "COP"));
  // Unsaid, the form offers the usual value: nothing to review unless there is none.
  if (amount !== null || (r.amount == null && item.expected)) unsure.delete("amount");
  else unsure.add("amount");

  // Pagos ticks this month's list (or the next one's, paid early): from the first of the month.
  const date = readDate(r.date, ctx.today, `${ctx.today.slice(0, 7)}-01`);
  if (date) unsure.delete("date");
  else unsure.add("date");

  return { type: item.type, id: item.id, amount, account: account?.id ?? null, date: date ?? ctx.today, unsure: RECURRING_FIELDS.filter((f) => unsure.has(f)) };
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
