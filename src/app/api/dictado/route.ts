import { geminiModels } from "@/lib/ai-provider";
import { incomeChecklist, incomeRow } from "@/lib/budget";
import { profileName } from "@/lib/brand";
import { loadData } from "@/lib/data";
import { deadline } from "@/lib/deadline";
import { splitTargets } from "@/lib/people";
import { loadShared } from "@/lib/shared-data";
import { knownCategories, monthlyChecklist, shiftMonth, todayInBogota, type AccountKind, type ChecklistItem } from "@/lib/finance";
import { createClient } from "@/lib/supabase/server";
import { draftInstructions, draftSchema, geminiAnswer, readDictation, type DraftContext, type DraftPeople, type DraftRecurring, type RecurringDraft, type RecurringTick } from "@/lib/voice-draft";

/** A voice note of about 45 s at 16 kHz, in base64; the phone stops recording at 30 s. */
const MAX_AUDIO = 1_600_000;
const MAX_TEXT = 500;
/** How long the person waits at most before the empty form opens. */
const LIMIT_MS = 40_000;
/** One model's turn: past this it is too slow today, and the next one is asked. */
const PER_MODEL_MS = 14_000;
/** Dictations per person in ten minutes: plenty for recording by voice, not for a script. */
const PER_TEN_MINUTES = 40;
const recent = new Map<string, number[]>();

/** Gemini's address; GUACA_GEMINI_BASE points it at a stand-in during end-to-end tests. */
const generateUrl = (model: string) => `${process.env.GUACA_GEMINI_BASE || "https://generativelanguage.googleapis.com"}/v1beta/models/${model}:generateContent`;

/**
 * Turns what the person said (a WAV voice note) or wrote into a draft of the «Nuevo movimiento»
 * form. Nothing is saved here: the form opens filled in and the person saves it. Their accounts
 * and categories are read with their session, so Row Level Security applies.
 */
export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) return Response.json({ error: "Dictar no está disponible ahora." }, { status: 503 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Inicia sesión de nuevo." }, { status: 401 });

  const now = Date.now();
  const mine = (recent.get(user.id) ?? []).filter((t) => now - t < 10 * 60_000);
  if (mine.length >= PER_TEN_MINUTES) return Response.json({ error: "Dictaste muchos seguidos. Espera unos minutos o escríbelo." }, { status: 429 });
  recent.set(user.id, [...mine, now]);

  let audio = "";
  let typed = "";
  try {
    const body = await request.json();
    audio = typeof body?.audio === "string" ? body.audio : "";
    typed = typeof body?.text === "string" ? body.text.trim() : "";
  } catch {
    return Response.json({ error: "No pude leer lo que mandaste." }, { status: 400 });
  }
  if (audio ? audio.length > MAX_AUDIO || !/^[A-Za-z0-9+/]+=*$/.test(audio) : !typed || typed.length > MAX_TEXT) {
    return Response.json({ error: audio ? "La nota de voz es muy larga. Dilo en menos de 30 segundos." : "Escribe qué pasó." }, { status: 400 });
  }

  const ctx = await draftContext(supabase, user);
  if (!ctx) return Response.json({ error: "No pude leer tus cuentas. Intenta de nuevo." }, { status: 500 });
  if (!ctx.accounts.length) return Response.json({ error: "Primero agrega una cuenta en Inicio." }, { status: 400 });

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: draftInstructions(ctx) }] },
    contents: [{ role: "user", parts: audio ? [{ inlineData: { mimeType: "audio/wav", data: audio } }, { text: "Esta es la nota de voz de la persona." }] : [{ text: typed }] }],
    // Room for the model's thinking too, which counts against the limit: a cut answer is not JSON.
    // Low thinking: reading a short note into a form needs little, and the person is waiting
    // (3.8 Flash thinks at medium by default, too slow here; every Gemini 3 Flash takes «low»).
    generationConfig: { responseMimeType: "application/json", responseSchema: draftSchema(ctx), maxOutputTokens: 8192, thinkingConfig: { thinkingLevel: "low" } },
  });
  const total = deadline(LIMIT_MS, request.signal);
  const signal = total.signal;
  /** One model's answer read whole within its turn: undefined when it did not answer in time or with an error. */
  const ask = async (model: string): Promise<{ status: number | null; answer?: unknown }> => {
    const turn = deadline(PER_MODEL_MS, signal);
    try {
      const res = await fetch(generateUrl(model), {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body,
        signal: turn.signal,
      });
      if (!res.ok) return { status: res.status };
      const json = await res.json();
      let answer: unknown = null;
      try {
        answer = JSON.parse(geminiAnswer(json));
      } catch {
        // Not JSON: treated as not understood.
      }
      return { status: res.status, answer };
    } catch {
      // No answer in its turn (or no connection): the next model.
      return { status: null };
    } finally {
      turn.done();
    }
  };

  try {
    // The person is waiting: an overloaded or slow model hands over to the next one at once.
    // What the person said is never logged, only how each model answered and how long it took.
    let status: number | null = null;
    for (const model of geminiModels()) {
      if (signal.aborted) break;
      const started = Date.now();
      const reply = await ask(model);
      status = reply.status;
      if (reply.answer !== undefined) {
        const dictation = readDictation(reply.answer, ctx);
        if (!dictation) return Response.json({ error: "No te entendí. Intenta otra vez o escríbelo." }, { status: 422 });
        if (!dictation.recurring) return Response.json(dictation);
        // A fixed bill or income: the row of Pagos it ticks, read the same way Pagos reads it.
        const tick = await recurringTick(dictation.recurring, ctx);
        return Response.json(typeof tick === "string" ? { heard: dictation.heard, draft: null, problem: tick } : { heard: dictation.heard, draft: null, tick });
      }
      console.error(`dictado: Gemini ${model} answered ${status ?? "nothing"} in ${Date.now() - started} ms`);
      // A key that is wrong or not allowed fails the same with every model.
      if (status === 401 || status === 403) break;
    }
    const message = signal.aborted
      ? "Tardó demasiado en entenderte. Intenta otra vez o escríbelo."
      : status === 429
        ? "Llegamos al límite de Gemini por ahora. Espera un momento o escríbelo."
        : "No pude entenderte ahora. Intenta otra vez o escríbelo.";
    return Response.json({ error: message }, { status: 502 });
  } finally {
    total.done();
  }
}

/**
 * The row of Pagos a dictated bill or income ticks: this month's still open (one not skipped
 * first), else the next month's, paid early. When both are done, what to tell the person.
 */
async function recurringTick(draft: RecurringDraft, ctx: DraftContext): Promise<RecurringTick | string> {
  const { accounts, bills, incomes, txs, skips, planned, today } = await loadData();
  const name = ctx.recurring?.find((r) => r.id === draft.id)?.name ?? (draft.type === "bill" ? "Ese pago fijo" : "Ese ingreso");
  const current = today.slice(0, 7);
  let listed = false;
  for (const month of [current, shiftMonth(current, 1)]) {
    const rows: ChecklistItem[] =
      draft.type === "bill"
        ? monthlyChecklist(accounts, bills, txs, month, today, skips, planned).filter((i) => i.type === "bill" && i.id === draft.id)
        : incomeChecklist(incomes, txs, month, today, skips, planned)
            .map(incomeRow)
            .filter((i) => i.id === draft.id);
    listed ||= rows.length > 0;
    const open = rows.filter((i) => !i.paid);
    const item = open.find((i) => !i.skipped) ?? open[0];
    if (item) return { draft, item, month };
  }
  if (!listed) return `«${name}» no está en Pagos este mes ni el próximo. Regístralo aquí como un movimiento.`;
  return draft.type === "bill" ? `«${name}» ya está pagado este mes y el próximo.` : `«${name}» ya llegó este mes y el próximo.`;
}

/** The fixed bills and incomes that can still be ticked this month or the next, with their usual value in pesos. */
function recurringOf(bills: Record<string, unknown>[], incomes: Record<string, unknown>[], month: string): DraftRecurring[] {
  const next = shiftMonth(month, 1);
  const running = (r: Record<string, unknown>) => (!r.ended_month || (r.ended_month as string) > month) && (!r.once_month || [month, next].includes(r.once_month as string));
  const pesos = (r: Record<string, unknown>) => (!r.currency || r.currency === "COP") && typeof r.amount === "number" ? r.amount : null;
  return [
    ...bills.filter(running).map((b) => ({ type: "bill" as const, id: b.id as string, name: b.name as string, expected: pesos(b), pays: (b.pays_account as string | null) ?? null })),
    ...incomes.filter(running).map((i) => ({ type: "income" as const, id: i.id as string, name: i.name as string, expected: pesos(i) })),
  ];
}

/**
 * Whom an expense can be divided with, as «Con alguien más» offers it: the people (with or without
 * an account between the two yet) and the groups. Only names go to the AI, never what anyone owes.
 */
async function peopleOf(supabase: Awaited<ReturnType<typeof createClient>>, user: { id: string; user_metadata?: Record<string, unknown> | null }): Promise<DraftPeople[]> {
  try {
    const { shared, ready } = await loadShared(supabase, user.id);
    if (!ready) return [];
    const name = profileName(user) || shared.members.find((m) => m.user_id === user.id)?.name || "Tú";
    // Before migration 0023 there are no accounts between two to create, as in the form.
    const targets = splitTargets(shared, user.id, name).filter((t) => shared.social || t.group);
    return targets.map((t) => ({ key: t.key, name: t.name, group: t.kind === "group", members: t.members, me: t.me }));
  } catch {
    // Without the people a dictation still records the movement; dividing it stays a tap away.
    return [];
  }
}

/** The person's accounts, categories, fixed bills and incomes, and whom they divide with, as the forms offer them. */
async function draftContext(supabase: Awaited<ReturnType<typeof createClient>>, user: { id: string; user_metadata?: Record<string, unknown> | null }): Promise<DraftContext | null> {
  const [accounts, currencies, usedInTxs, usedInBills, budgeted, transfers, bills, incomes, people] = await Promise.all([
    supabase.from("accounts").select("id, name, kind").order("created_at"),
    // Its own read: before migration 0030 there is no currency and everything is in pesos.
    supabase.from("accounts").select("id, currency"),
    supabase.from("transactions").select("category").not("category", "is", null).order("created_at", { ascending: false }).limit(1000),
    supabase.from("bills").select("category").not("category", "is", null),
    supabase.from("budgets").select("category"),
    supabase.rpc("transfers_ready"),
    // All columns: the newer ones (currency, pays_account, once_month) may not exist yet.
    supabase.from("bills").select("*").order("due_day"),
    supabase.from("incomes").select("*").order("day"),
    peopleOf(supabase, user),
  ]);
  if (accounts.error) return null;
  const currencyOf = new Map((currencies.data ?? []).map((r) => [r.id as string, r.currency as string]));
  const today = todayInBogota();
  return {
    accounts: (accounts.data ?? []).map((a) => ({ id: a.id as string, name: a.name as string, kind: a.kind as AccountKind, currency: currencyOf.get(a.id as string) ?? "COP" })),
    categories: knownCategories([...(usedInTxs.data ?? []), ...(usedInBills.data ?? []), ...(budgeted.data ?? [])].map((r) => r.category as string)),
    today,
    transfers: !transfers.error,
    recurring: recurringOf(bills.data ?? [], incomes.data ?? [], today.slice(0, 7)),
    people,
  };
}
