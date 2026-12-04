"use client";

import { useActionState } from "react";
import { markPaid, type FormState } from "@/app/actions";
import { favoriteFirst, formatDate, monthName, type Account } from "@/lib/finance";
import type { RecurringField, RecurringTick, TxDraft } from "@/lib/voice-draft";
import { AmountField } from "./amount-field";
import { DateField } from "./date-field";
import { Icon } from "./icons";
import { SelectField } from "./pickers";
import { SubmitButton } from "./submit-button";

type AccountOption = Pick<Account, "id" | "name" | "kind" | "favorite" | "currency">;

const holdsMoney = (a: AccountOption) => a.kind === "savings" || a.kind === "cash";

/** Under a field the dictation could not fill or was unsure of: the colour never speaks alone. */
function Review({ on, children }: { on: boolean; children: string }) {
  if (!on) return null;
  return (
    <span className="review-note">
      <Icon name="alert" className="size-4 shrink-0 text-warn" />
      {children}
    </span>
  );
}

/** «No era esto»: the same dictation as a movement of the «Nuevo movimiento» form. */
export function tickAsMovement({ draft, item }: RecurringTick): TxDraft {
  const amount = draft.amount ?? item.expected ?? null;
  const base = { amount, date: draft.date, note: item.name, category: null };
  if (draft.type === "income") return { ...base, kind: "income", account: draft.account, source: null, unsure: draft.account ? [] : ["account"] };
  // A card's or loan's instalment is a payment to it.
  if (item.paysDebt) return { ...base, kind: "payment", account: item.paysDebt, source: draft.account, unsure: draft.account ? [] : ["source"] };
  return { ...base, kind: "expense", account: draft.account, source: null, unsure: draft.account ? ["category"] : ["account", "category"] };
}

/**
 * A fixed bill paid or a scheduled income received, dictated from anywhere: the same «Marcar
 * pagado» (or «Marcar recibido») as its row in Pagos, filled in with what was said.
 */
export function RecurringTickForm({
  tick,
  accounts,
  today,
  onDone,
  onNotThis,
}: {
  tick: RecurringTick;
  accounts: AccountOption[];
  today: string;
  onDone: (message: string) => void;
  onNotThis: () => void;
}) {
  const { draft, item, month } = tick;
  const income = draft.type === "income";
  // An instalment can come from a source that is not recorded, like in Pagos.
  const otherSource = !income && Boolean(item.paysDebt);
  // As in Pagos: cards and savings for a bill, savings and cash for an instalment or an income;
  // in pesos, or in the row's own currency.
  const usable = favoriteFirst(accounts.filter((a) => (income || item.paysDebt ? holdsMoney(a) : a.kind !== "loan")))
    .filter((a) => !a.currency || a.currency === "COP" || (!item.planned && a.currency === item.foreign?.currency));
  const options = [...(otherSource ? [{ value: "", label: "Otra fuente (no registrada)" }] : []), ...usable.map((a) => ({ value: a.id, label: a.name, star: Boolean(a.favorite) }))];
  const usual = usable.some((a) => a.id === item.quick?.accountId) ? item.quick!.accountId! : null;
  const account = draft.account && usable.some((a) => a.id === draft.account) ? draft.account : (usual ?? (otherSource ? "" : (usable[0]?.id ?? "")));
  // An income unsaid arrives where it is set to arrive: nothing to review there.
  const review = (field: RecurringField) => draft.unsure.includes(field) && !(field === "account" && income && !draft.account && account === usual && usual);
  const inOther = item.foreign && !item.planned ? item.foreign : null;
  const ahead = month !== today.slice(0, 7);
  const doneWord = income ? "recibido" : "pagado";

  const [state, action] = useActionState<FormState, FormData>(async (prev: FormState, form: FormData) => {
    const result = await markPaid(prev, form);
    if (!result.error) onDone(`${item.name} quedó ${doneWord}.`);
    return result;
  }, {});

  return (
    <form action={action} className="flex flex-col gap-4" data-recurring={draft.type}>
      <input type="hidden" name="type" value={draft.type} />
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="month" value={month} />
      {item.forDate && <input type="hidden" name="for_date" value={item.forDate} />}
      {item.paysDebt && <input type="hidden" name="pays" value="1" />}

      <div className="flex items-center gap-3 rounded-2xl bg-brand/8 p-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
          <Icon name={income ? "income" : "bills"} className="size-5" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold" data-recurring-name>
            {item.name}
          </span>
          <span className="text-sm text-ink-2">
            {income ? "Ingreso fijo" : "Pago fijo"}
            {item.due ? ` · ${income ? "llega" : "vence"} el ${formatDate(item.due).slice(0, -5)}` : ""}
          </span>
        </span>
      </div>
      {ahead && (
        <p className="review-note">
          <Icon name="alert" className="size-4 shrink-0 text-warn" />
          {`El de ${monthName(today.slice(0, 7))} ya está ${doneWord}: queda para ${monthName(month)}.`}
        </p>
      )}

      <AmountField
        hero
        label={income ? "¿Cuánto llegó?" : "¿Cuánto pagaste?"}
        defaultValue={inOther ? null : (draft.amount ?? item.expected)}
        currency={inOther?.currency ?? "COP"}
        original={inOther?.original ?? null}
        lock={inOther ? null : "COP"}
        required
      />
      <Review on={review("amount")}>{draft.amount ? "Revisa el monto." : "No entendí cuánto fue: escríbelo."}</Review>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          {income ? "Llegó a" : item.paysDebt ? "Sale de" : "Con qué pagaste"}
          <SelectField name="account_id" options={options} defaultValue={account} required={!otherSource} placeholder={income ? "Elige la cuenta" : "Elige con qué"} />
          <Review on={review("account")}>{account ? (income ? "Revisa a dónde llegó." : "Revisa con qué pagaste.") : income ? "Elige a dónde llegó: no lo entendí." : "Elige con qué pagaste: no lo entendí."}</Review>
        </label>
        <label className="field">
          Fecha
          <DateField name="occurred_on" defaultValue={draft.date} min={`${today.slice(0, 7)}-01`} max={today} required />
          <Review on={review("date")}>No entendí la fecha: quedó hoy.</Review>
        </label>
      </div>

      {state.error && (
        <p role="alert" className="alert">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn">Marcar {doneWord}</SubmitButton>
        <button type="button" className="btn-quiet" onClick={onNotThis} data-not-this>
          No era {income ? "este ingreso" : "este pago"}
        </button>
      </div>
    </form>
  );
}
