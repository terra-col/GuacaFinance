import { test } from "node:test";
import assert from "node:assert/strict";
import { draftInstructions, draftKinds, draftSchema, geminiAnswer, readDictation, type DraftContext } from "./voice-draft.ts";
import { downsample, encodeWav, peak, toBase64 } from "./wav.ts";

// Made-up accounts: never real ones in tests.
const ctx: DraftContext = {
  accounts: [
    { id: "a1", name: "Banco Sol", kind: "savings" },
    { id: "a2", name: "Billetera Lima", kind: "savings" },
    { id: "a3", name: "Visa Oro", kind: "credit_card" },
    { id: "a4", name: "Efectivo", kind: "cash" },
    { id: "a5", name: "Cuenta dólares", kind: "savings", currency: "USD" },
  ],
  categories: ["Ocio", "Mercado", "Restaurantes", "Transporte", "Otros", "Gasolina"],
  today: "2026-12-03",
  transfers: true,
};

const answer = (over: Record<string, unknown> = {}) => ({
  heard: "Agrega un gasto por Billetera Lima de 10.000 en mercado",
  understood: true,
  kind: "expense",
  amount: 10000,
  currency: "COP",
  account: "a2",
  source: null,
  category: "Mercado",
  date: null,
  note: "",
  unsure: [],
  ...over,
});

test("dictation: a clear expense becomes a draft with nothing to review", () => {
  assert.deepEqual(readDictation(answer(), ctx), {
    heard: "Agrega un gasto por Billetera Lima de 10.000 en mercado",
    draft: { kind: "expense", amount: 10000, account: "a2", source: null, category: "Mercado", date: "2026-12-03", note: "", unsure: [] },
  });
});

test("dictation: what was not said stays empty and marked", () => {
  const d = readDictation(answer({ kind: "nada", amount: null, account: null, category: null, unsure: ["kind"] }), ctx)!.draft!;
  assert.equal(d.kind, "expense");
  assert.equal(d.amount, null);
  assert.equal(d.account, null);
  assert.deepEqual(d.unsure, ["kind", "amount", "account", "category"]);
});

test("dictation: never an account, category or date from outside the person's lists", () => {
  const d = readDictation(answer({ account: "otra", category: "Lujos", date: "2027-01-01" }), ctx)!.draft!;
  assert.equal(d.account, null);
  assert.equal(d.category, null);
  assert.equal(d.date, "2026-12-03", "a future date falls back to today");
  assert.deepEqual(d.unsure, ["account", "category", "date"]);
  assert.equal(readDictation(answer({ date: "2026-02-30" }), ctx)!.draft!.date, "2026-12-03");
  assert.equal(readDictation(answer({ date: "2026-12-02" }), ctx)!.draft!.date, "2026-12-02");
  assert.equal(readDictation(answer({ category: "mercado" }), ctx)!.draft!.category, "Mercado", "categories match without caring about capitals");
});

test("dictation: the account must take that kind of movement", () => {
  // An income cannot land on a credit card; an expense with it is fine.
  assert.equal(readDictation(answer({ kind: "income", account: "a3" }), ctx)!.draft!.account, null);
  assert.equal(readDictation(answer({ account: "a3" }), ctx)!.draft!.account, "a3");
  const pay = readDictation(answer({ kind: "payment", account: "a3", source: "a1", category: "Mercado" }), ctx)!.draft!;
  assert.deepEqual([pay.account, pay.source, pay.category, pay.unsure], ["a3", "a1", null, []]);
  // Where a payment came from, unsaid, is asked; a transfer needs both ends, and two different ones.
  assert.deepEqual(readDictation(answer({ kind: "payment", account: "a3" }), ctx)!.draft!.unsure, ["source"]);
  const tr = readDictation(answer({ kind: "transfer", account: "a2", source: "a2" }), ctx)!.draft!;
  assert.deepEqual([tr.source, tr.unsure], [null, ["source"]]);
});

test("dictation: amounts in pesos only, rounded; other currencies go back to the person", () => {
  assert.equal(readDictation(answer({ amount: 10000.4 }), ctx)!.draft!.amount, 10000);
  assert.equal(readDictation(answer({ currency: "USD", amount: 20 }), ctx)!.draft!.amount, null);
  assert.equal(readDictation(answer({ account: "a5", amount: 20 }), ctx)!.draft!.amount, null, "an account in dollars");
  assert.equal(readDictation(answer({ amount: -5 }), ctx)!.draft!.amount, null);
});

test("dictation: something that is not a movement, and answers that are not answers", () => {
  assert.deepEqual(readDictation(answer({ understood: false, heard: "hola" }), ctx), { heard: "hola", draft: null });
  assert.equal(readDictation("texto", ctx), null);
  assert.equal(readDictation(null, ctx), null);
});

test("dictation: transfers only once they exist and with two accounts to move between", () => {
  assert.deepEqual(draftKinds(ctx), ["expense", "income", "payment", "transfer"]);
  assert.deepEqual(draftKinds({ ...ctx, transfers: false }), ["expense", "income", "payment"]);
  const d = readDictation(answer({ kind: "transfer" }), { ...ctx, transfers: false })!.draft!;
  assert.deepEqual([d.kind, d.unsure.includes("kind")], ["expense", true]);
});

test("dictation: the instructions name accounts and categories, never balances; the schema limits ids", () => {
  const text = draftInstructions(ctx);
  assert.match(text, /Billetera Lima/);
  assert.match(text, /Hoy es 2026-12-03 \(jueves\)/);
  const schema = draftSchema(ctx);
  assert.deepEqual(schema.properties.account.enum, ["a1", "a2", "a3", "a4", "a5"]);
  assert.deepEqual(schema.required, schema.propertyOrdering);
});

// Made-up fixed bills and incomes.
const withRecurring: DraftContext = {
  ...ctx,
  recurring: [
    { type: "bill", id: "b1", name: "Arriendo", expected: 1_200_000, pays: null },
    { type: "bill", id: "b2", name: "Cuota Visa", expected: 300_000, pays: "a3" },
    { type: "bill", id: "b3", name: "Luz", expected: null, pays: null },
    { type: "income", id: "i1", name: "Salario", expected: 4_000_000 },
  ],
};

test("dictation: a fixed bill paid is a tick of it, with its usual value when none was said", () => {
  const r = readDictation(answer({ kind: "bill", recurring: "b1", amount: null, account: "a3", category: null, unsure: ["amount"] }), withRecurring)!;
  assert.equal(r.draft, null);
  assert.deepEqual(r.recurring, { type: "bill", id: "b1", amount: null, account: "a3", date: "2026-12-03", unsure: [] });
  // No usual value: the amount must be written.
  assert.deepEqual(readDictation(answer({ kind: "bill", recurring: "b3", amount: null }), withRecurring)!.recurring!.unsure, ["amount"]);
});

test("dictation: an instalment comes out of savings or cash; an income arrives at them", () => {
  assert.equal(readDictation(answer({ kind: "bill", recurring: "b2", account: "a3" }), withRecurring)!.recurring!.account, null);
  assert.equal(readDictation(answer({ kind: "bill", recurring: "b2", account: "a1" }), withRecurring)!.recurring!.account, "a1");
  const salary = readDictation(answer({ kind: "scheduled", recurring: "i1", amount: 4_100_000, account: "a3" }), withRecurring)!.recurring!;
  assert.deepEqual(salary, { type: "income", id: "i1", amount: 4_100_000, account: null, date: "2026-12-03", unsure: ["account"] });
});

test("dictation: a tick dates from this month; an unknown bill or income is a movement to review", () => {
  assert.deepEqual(readDictation(answer({ kind: "bill", recurring: "b1", date: "2026-11-28" }), withRecurring)!.recurring!.unsure, ["date"]);
  // A bill id with the income kind, or one that is not the person's.
  const wrong = readDictation(answer({ kind: "scheduled", recurring: "b1", account: "a1", category: null }), withRecurring)!;
  assert.equal(wrong.recurring, undefined);
  assert.equal(wrong.draft!.kind, "income");
  const unknown = readDictation(answer({ kind: "bill", recurring: "zz" }), withRecurring)!.draft!;
  assert.equal(unknown.kind, "expense");
  assert.ok(unknown.unsure.includes("kind"));
});

test("dictation: fixed bills and incomes in the instructions and the schema only when there are some", () => {
  const text = draftInstructions(withRecurring);
  assert.match(text, /Pagos fijos: .*"Arriendo".*"cuota_de":"Visa Oro"/);
  assert.match(text, /Ingresos fijos: .*"Salario"/);
  const schema = draftSchema(withRecurring) as { properties: Record<string, { enum?: string[] }> };
  assert.deepEqual(schema.properties.kind.enum, ["expense", "income", "payment", "transfer", "bill", "scheduled"]);
  assert.deepEqual(schema.properties.recurring.enum, ["b1", "b2", "b3", "i1"]);
  assert.doesNotMatch(draftInstructions(ctx), /Pagos fijos|scheduled/);
  assert.equal((draftSchema(ctx) as { properties: Record<string, unknown> }).properties.recurring, undefined);
});

test("dictation: Gemini's text without its thoughts", () => {
  assert.equal(geminiAnswer({ candidates: [{ content: { parts: [{ text: "pensando", thought: true }, { text: ' {"a":1} ' }] } }] }), '{"a":1}');
  assert.equal(geminiAnswer({}), "");
});

test("wav: header, length and clipping", () => {
  const wav = encodeWav(new Float32Array([0, 1, -1, 2]), 16000);
  const view = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(...wav.subarray(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...wav.subarray(8, 12)), "WAVE");
  assert.equal(wav.length, 44 + 8);
  assert.equal(view.getUint32(24, true), 16000);
  assert.deepEqual([0, 1, 2, 3].map((i) => view.getInt16(44 + i * 2, true)), [0, 32767, -32768, 32767]);
  assert.equal(toBase64(new Uint8Array([104, 111, 108, 97])), "aG9sYQ==");
});

test("wav: down to 16 kHz in one channel, and how loud it was", () => {
  // 48 kHz to 16 kHz: every three samples become their average; two channels are mixed.
  const left = new Float32Array([0.3, 0.3, 0.3, -0.6, -0.6, -0.6, 0.9]);
  const right = new Float32Array([0.1, 0.1, 0.1, 0, 0, 0, 0.9]);
  const out = downsample([left, right], 48000, 16000);
  assert.equal(out.length, 2);
  assert.deepEqual([...out].map((v) => Math.round(v * 100) / 100), [0.2, -0.3]);
  assert.equal(downsample([new Float32Array(16000)], 16000).length, 16000);
  assert.throws(() => downsample([new Float32Array(10)], 8000));
  assert.equal(peak(new Float32Array([0.1, -0.5, 0.2])), 0.5);
});

// Made-up people and groups: never real ones in tests.
const withPeople: DraftContext = {
  ...ctx,
  people: [
    { key: "p:ana", name: "Ana", group: false, members: [{ id: "m-yo", name: "Beto" }, { id: "m-ana", name: "Ana Ríos" }], me: "m-yo" },
    { key: "p:nuevo", name: "Caro", group: false, members: [{ id: "me", name: "Beto" }, { id: "other", name: "Caro" }], me: "me" },
    { key: "g:casa", name: "Casa", group: true, members: [{ id: "c-yo", name: "Beto" }, { id: "c-ana", name: "Ana Ríos" }, { id: "c-dani", name: "Dani" }], me: "c-yo" },
  ],
};

test("dictation: an expense divided by voice, with whom, who paid and how", () => {
  const half = readDictation(answer({ category: "Restaurantes", split_with: "p:ana", paid_by: "yo", split_how: "iguales" }), withPeople)!;
  assert.deepEqual(half.draft!.split, { with: "p:ana", paidBy: "m-yo", among: "equal" });
  assert.deepEqual(half.draft!.unsure, []);
  // Ana paid and it is all mine: among the ones who did not pay. The name without accents, first name only.
  const theirs = readDictation(answer({ split_with: "p:ana", paid_by: "ana", split_how: "otros" }), withPeople)!;
  assert.deepEqual(theirs.draft!.split, { with: "p:ana", paidBy: "m-ana", among: "others" });
  // Someone with no account between the two yet, and a group.
  assert.deepEqual(readDictation(answer({ split_with: "p:nuevo", paid_by: "Caro", split_how: "iguales" }), withPeople)!.draft!.split, { with: "p:nuevo", paidBy: "other", among: "equal" });
  assert.deepEqual(readDictation(answer({ split_with: "g:casa", paid_by: "Dani", split_how: "iguales" }), withPeople)!.draft!.split, { with: "g:casa", paidBy: "c-dani", among: "equal" });
});

test("dictation: a division that is not clear opens to review, never guessed", () => {
  // Someone not in the group paid: the person speaking, to review.
  const stranger = readDictation(answer({ split_with: "g:casa", paid_by: "Eva", split_how: "iguales" }), withPeople)!;
  assert.deepEqual(stranger.draft!.split, { with: "g:casa", paidBy: "c-yo", among: "equal" });
  assert.ok(stranger.draft!.unsure.includes("split"));
  // In amounts or percentages: equal parts, to review.
  const other = readDictation(answer({ split_with: "p:ana", paid_by: "yo", split_how: null }), withPeople)!;
  assert.equal(other.draft!.split!.among, "equal");
  assert.ok(other.draft!.unsure.includes("split"));
  // Someone not on the list: no split, and «split» to review when said.
  const unknown = readDictation(answer({ split_with: "p:zoe", paid_by: "yo", split_how: "iguales", unsure: ["split"] }), withPeople)!;
  assert.equal(unknown.draft!.split, undefined);
  assert.deepEqual(unknown.draft!.unsure, ["split"]);
  // Only expenses are divided.
  const income = readDictation(answer({ kind: "income", account: "a1", category: null, split_with: "p:ana", paid_by: "yo", split_how: "iguales", unsure: ["split"] }), withPeople)!;
  assert.equal(income.draft!.split, undefined);
  assert.ok(!income.draft!.unsure.includes("split"));
});

test("dictation: the people go to the AI by name only, and the schema only takes their ids", () => {
  const text = draftInstructions(withPeople);
  assert.match(text, /Personas y grupos con que divide gastos/);
  assert.match(text, /"integrantes":\["Ana Ríos","Dani"\]/);
  assert.doesNotMatch(text, /m-ana|c-dani/);
  const schema = draftSchema(withPeople) as { properties: Record<string, { enum?: string[] }> };
  assert.deepEqual(schema.properties.split_with.enum, ["p:ana", "p:nuevo", "g:casa"]);
  assert.deepEqual(schema.properties.split_how.enum, ["iguales", "otros", "porcentajes", "montos"]);
  // Without people, nothing about dividing.
  assert.doesNotMatch(draftInstructions(ctx), /split_with/);
  assert.equal("split_with" in (draftSchema(ctx) as { properties: object }).properties, false);
});

test("dictation: divided in percentages or amounts, with the one left unsaid taking the rest", () => {
  // «Pagué 10.000 con Ana y yo pago el 30 %»: Ana takes the 70 %.
  const thirty = readDictation(answer({ split_with: "p:ana", paid_by: "yo", split_how: "porcentajes", split_parts: [{ quien: "yo", valor: 30 }] }), withPeople)!;
  assert.deepEqual(thirty.draft!.split, { with: "p:ana", paidBy: "m-yo", among: "percent", parts: [{ id: "m-yo", value: 3000 }, { id: "m-ana", value: 7000 }] });
  assert.deepEqual(thirty.draft!.unsure, []);
  // Amounts: «a mí me tocan 4 mil», of 10.000 between two.
  const pesos = readDictation(answer({ split_with: "p:ana", paid_by: "Ana", split_how: "montos", split_parts: [{ quien: "yo", valor: 4000 }] }), withPeople)!;
  assert.deepEqual(pesos.draft!.split, { with: "p:ana", paidBy: "m-ana", among: "exact", parts: [{ id: "m-yo", value: 4000 }, { id: "m-ana", value: 6000 }] });
  // A group: two said, the third takes the rest; someone with 0 is left out.
  const group = readDictation(answer({ split_with: "g:casa", paid_by: "yo", split_how: "porcentajes", split_parts: [{ quien: "yo", valor: 50 }, { quien: "Dani", valor: 50 }] }), withPeople)!;
  assert.deepEqual(group.draft!.split!.parts, [{ id: "c-yo", value: 5000 }, { id: "c-dani", value: 5000 }]);
  const third = readDictation(answer({ split_with: "g:casa", paid_by: "yo", split_how: "porcentajes", split_parts: [{ quien: "yo", valor: 20 }, { quien: "Ana Ríos", valor: 30 }] }), withPeople)!;
  assert.deepEqual(third.draft!.split!.parts, [{ id: "c-yo", value: 2000 }, { id: "c-ana", value: 3000 }, { id: "c-dani", value: 5000 }]);
});

test("dictation: parts that do not add up, or name a stranger, go back to equal parts to review", () => {
  for (const parts of [[{ quien: "yo", valor: 30 }, { quien: "Ana", valor: 30 }], [{ quien: "Eva", valor: 50 }], [{ quien: "yo", valor: 120 }], []]) {
    const d = readDictation(answer({ split_with: "p:ana", paid_by: "yo", split_how: "porcentajes", split_parts: parts }), withPeople)!.draft!;
    assert.equal(d.split!.among, "equal", JSON.stringify(parts));
    assert.ok(d.unsure.includes("split"), JSON.stringify(parts));
  }
  // Amounts with no amount said cannot be checked.
  const noAmount = readDictation(answer({ amount: null, split_with: "p:ana", paid_by: "yo", split_how: "montos", split_parts: [{ quien: "yo", valor: 4000 }] }), withPeople)!.draft!;
  assert.equal(noAmount.split!.among, "equal");
  assert.ok(noAmount.unsure.includes("split"));
  // Who paid unsaid: the person speaking, to review.
  const payer = readDictation(answer({ split_with: "p:ana", paid_by: null, split_how: "iguales" }), withPeople)!.draft!;
  assert.equal(payer.split!.paidBy, "m-yo");
  assert.ok(payer.unsure.includes("split"));
});

test("dictation: a date not said is today, with nothing to review", () => {
  const d = readDictation(answer({ date: null, unsure: ["date"] }), ctx)!.draft!;
  assert.equal(d.date, "2026-12-03");
  assert.deepEqual(d.unsure, []);
  // Said but out of range: today, to review.
  assert.ok(readDictation(answer({ date: "2027-01-10" }), ctx)!.draft!.unsure.includes("date"));
});
