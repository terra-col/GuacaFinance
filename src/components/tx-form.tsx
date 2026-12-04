"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { saveTx, type FormState } from "@/app/actions";
import { divideMovement } from "@/app/shared-actions";
import { contactPhone } from "@/lib/contacts";
import { DateField } from "./date-field";
import { AmountField } from "./amount-field";
import { useTransfersReady } from "./currency-context";
import { isCurrency } from "@/lib/currency";
import { CategoryField, SelectField, type PickOption } from "./pickers";
import { useSharedReady } from "./shared-ready";
import { SplitPanel, draftShares, draftSplit } from "./split-panel";
import { SplitWith, type Dividing } from "./split-with";
import { SubmitButton } from "./submit-button";
import { Icon } from "./icons";
import type { DraftField, TxDraft } from "@/lib/voice-draft";
import {
  accountForeign,
  allowedTxKinds,
  favoriteAccountId,
  favoriteFirst,
  type Account,
  type Tx,
  type TxKind,
} from "@/lib/finance";

const KIND_OPTIONS: { kind: TxKind; label: string }[] = [
  { kind: "expense", label: "Gasto o compra" },
  { kind: "payment", label: "Pago a tarjeta o crédito" },
  { kind: "income", label: "Ingreso" },
  { kind: "transfer", label: "Traslado entre cuentas" },
];

type AccountOption = Pick<Account, "id" | "name" | "kind" | "favorite" | "currency">;

const GROUP: Record<Account["kind"], string> = { savings: "Cuentas bancarias", cash: "Efectivo", credit_card: "Tarjetas de crédito", loan: "Préstamos" };
const KIND_ORDER: Account["kind"][] = ["savings", "cash", "credit_card", "loan"];

/** Accounts as picker options: grouped by kind, the favourite first in its group and starred. */
function accountOptions(accounts: AccountOption[]): PickOption[] {
  return KIND_ORDER.flatMap((kind) =>
    favoriteFirst(accounts.filter((a) => a.kind === kind)).map((a) => {
      const code = accountForeign(a);
      return { value: a.id, label: code ? `${a.name} · ${code}` : a.name, group: GROUP[kind], star: Boolean(a.favorite) };
    }),
  );
}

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

/** A numbered hint of the guided first movement, right above the field it explains. */
function GuideTip({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="guide-tip rise" data-guide-tip={n}>
      <span className="guide-tip-n" aria-hidden="true">
        {n}
      </span>
      <span>{children}</span>
    </p>
  );
}

/**
 * Records a movement, or edits one when `tx` is given. Editing keeps the
 * movement's link to a fixed payment or an income, and calls `onDone` once saved.
 */
export function TxForm({
  accounts,
  today,
  tx,
  draft,
  guide = false,
  onDone,
}: {
  accounts: AccountOption[];
  today: string;
  tx?: Tx;
  /** A dictated movement: the form opens filled in, with what to review marked. */
  draft?: TxDraft;
  /** The guided first movement: a numbered hint above each thing to fill in. */
  guide?: boolean;
  onDone?: (message: string) => void;
}) {
  const sharedReady = useSharedReady();
  const router = useRouter();
  // A dictated expense said to be divided opens with «Con alguien más» on.
  const [split, setSplit] = useState(Boolean(draft?.kind === "expense" && (draft.split || draft.unsure.includes("split"))));
  const [dividing, setDividing] = useState<Dividing | null>(null);
  const [splitting, setSplitting] = useState(false);
  const [amount, setAmount] = useState(tx?.amount ?? draft?.amount ?? 0);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [kind, setKind] = useState<TxKind>(tx?.kind ?? draft?.kind ?? "expense");
  const divides = !tx && split && kind === "expense";
  const otherPays = Boolean(divides && dividing && dividing.draft.paidBy !== dividing.target.me);
  const [state, action] = useActionState<FormState, FormData>(
    async (prev: FormState, form: FormData) => {
      const chosen = divides ? dividing : null;
      if (chosen && chosen.draft.paidBy !== chosen.target.me) {
        // Not one's money: an expense of theirs, never a movement of one's own.
        const order = new FormData();
        for (const key of ["amount", "occurred_on", "category", "description", "phone", "currency", "original", "rate", "currencies"]) order.set(key, String(form.get(key) ?? ""));
        order.set("name", String(form.get("person") ?? ""));
        order.set("group", chosen.target.group ?? "");
        order.set("person", chosen.target.person ?? "");
        order.set("paid_by", chosen.draft.paidBy);
        order.set("split", JSON.stringify(draftSplit(chosen.draft)));
        const { error } = await divideMovement(order);
        if (error) return { error };
        onDone?.("Anotado. Tus cuentas no se movieron.");
        return {};
      }
      const result = await saveTx(prev, form);
      if (result.error) return result;
      let message = result.message ?? "Guardado.";
      if (chosen && result.id) {
        const order = new FormData();
        order.set("tx", result.id);
        order.set("split", JSON.stringify(draftSplit(chosen.draft)));
        order.set("group", chosen.target.group ?? "");
        order.set("person", chosen.target.person ?? "");
        order.set("name", String(form.get("person") ?? ""));
        order.set("phone", String(form.get("phone") ?? ""));
        let divided = false;
        try {
          divided = !(await divideMovement(order)).error;
        } catch {
          // No connection: the movement is saved all the same.
        }
        message = divided ? "Registrado y dividido." : "Registrado. Falta dividirlo.";
        // It stays saved: what is left is choosing again, never recording it twice.
        if (!divided) router.push(`/compartidos?dividir=${result.id}`);
      }
      onDone?.(message);
      return result;
    },
    {},
  );
  const editing = Boolean(tx);
  // Keep the original values when the person flips back to the movement's own kind.
  const own = tx && kind === tx.kind ? tx : undefined;
  // The same for a dictated movement: its accounts and category belong to the kind it was dictated as.
  const dictated = draft && kind === draft.kind ? draft : undefined;
  const review = (field: DraftField) => Boolean(dictated?.unsure.includes(field));
  // The favourite account first, and already chosen for a new expense or payment.
  const savings = favoriteFirst(accounts.filter((a) => a.kind === "savings" || a.kind === "cash"));
  // A transfer goes between two of one's own savings or cash (migration 0031).
  const transfers = useTransfersReady() && savings.length >= 2;
  const kinds = KIND_OPTIONS.filter((o) => o.kind !== "transfer" || transfers || tx?.kind === "transfer");
  const targets = kind === "transfer" ? savings : favoriteFirst(accounts.filter((a) => allowedTxKinds(a.kind).includes(kind)));
  const favorite = favoriteAccountId(accounts);
  // The accounts chosen, to know the currency: an account in dollars takes its movements in dollars.
  const firstSource = own
    ? (own.source_account_id ?? "")
    : dictated?.source
      ? dictated.source
      : kind === "transfer"
        ? (favorite ?? savings[0]?.id ?? "")
        : (favorite ?? "");
  const firstTarget =
    own?.account_id ??
    // An account the dictation did not name stays empty, to be chosen.
    (dictated ? (dictated.account ?? "") : undefined) ??
    (kind === "transfer"
      ? (savings.find((a) => a.id !== firstSource)?.id ?? "")
      : kind !== "payment" && targets.some((a) => a.id === favorite)
        ? favorite!
        : (targets[0]?.id ?? ""));
  const [picked, setPicked] = useState<{ kind: TxKind; target: string; source: string } | null>(null);
  const chosen = picked && picked.kind === kind ? picked : { kind, target: firstTarget, source: firstSource };
  const pick = (part: Partial<typeof chosen>) => setPicked({ ...chosen, ...part });
  const currencyOf = (id: string) => accountForeign(accounts.find((a) => a.id === id) ?? {});
  const lock = currencyOf(chosen.target) ?? (kind === "payment" || kind === "transfer" ? currencyOf(chosen.source) : null);
  // Dollars to euros in one go would need two rates: through pesos, in two transfers.
  const twoForeign = kind === "transfer" && currencyOf(chosen.target) && currencyOf(chosen.source) && currencyOf(chosen.target) !== currencyOf(chosen.source);
  const sameAccount = kind === "transfer" && chosen.target === chosen.source;

  return (
    // Lives inside a sheet (new or edit), so it has no card or title of its own.
    <form
      action={action}
      // Checked before sending: once sent, React empties the date and the note.
      onSubmit={(e) => {
        let problem: string | null = null;
        if (divides && !dividing) problem = "Elige con quién lo divides.";
        else if (divides && dividing && !dividing.target.group && !dividing.target.person) {
          const typed = new FormData(e.currentTarget);
          if (!String(typed.get("person") ?? "").trim()) problem = "Escribe el nombre de la persona.";
          else if (contactPhone(String(typed.get("phone") ?? "")) === "invalid") problem = "Revisa el celular de la persona.";
        }
        setInvalid(problem);
        if (problem) e.preventDefault();
      }}
      // Enter inside the split view would record the movement.
      onKeyDown={(e) => {
        if (splitting && e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
      className="flex flex-col gap-4"
    >
      {splitting && dividing && (
        <SplitPanel
          amount={amount}
          members={dividing.target.members}
          me={dividing.target.me}
          draft={dividing.draft}
          onChange={(draft) => setDividing({ target: dividing.target, draft })}
          onClose={() => setSplitting(false)}
          fixedPayer={false}
        />
      )}
      <div hidden={splitting} className="flex flex-col gap-4">
      {editing && <input type="hidden" name="id" value={tx!.id} />}
      {guide && <GuideTip n={1}>Escribe cuánto fue.</GuideTip>}
      <AmountField
        key={lock ?? "free"}
        lock={lock}
        hero
        label={kind === "income" ? "¿Cuánto llegó?" : kind === "payment" ? "¿Cuánto pagaste?" : kind === "transfer" ? "¿Cuánto trasladas?" : "¿Cuánto fue?"}
        defaultValue={tx?.amount ?? draft?.amount}
        currency={isCurrency(tx?.currency) ? tx.currency : "COP"}
        original={tx?.original_amount ? Number(tx.original_amount) : null}
        rate={tx?.rate ? Number(tx.rate) : null}
        onValue={setAmount}
        required
      />
      <Review on={review("amount")}>{draft?.amount ? "Revisa el monto." : "No entendí cuánto fue: escríbelo."}</Review>
      {editing ? (
        <input type="hidden" name="kind" value={kind} />
      ) : (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Tipo de movimiento</legend>
          {guide && <GuideTip n={2}>Elige qué fue: un gasto, un ingreso o el pago de una tarjeta o crédito.</GuideTip>}
          {kinds.map((option) => (
            <label
              key={option.kind}
              className="month-chip px-3.5"
            >
              <input
                className="sr-only"
                type="radio"
                name="kind"
                value={option.kind}
                checked={kind === option.kind}
                onChange={() => setKind(option.kind)}
              />
              {option.label}
            </label>
          ))}
          <Review on={review("kind")}>Revisa qué tipo de movimiento es.</Review>
        </fieldset>
      )}

      {targets.length === 0 ? (
        <p className="text-sm text-ink-3">
          No tienes una cuenta a la que aplique este movimiento.
        </p>
      ) : (
        <>
          {guide && (
            <GuideTip n={3}>
              {kind === "income" ? "Elige a qué cuenta llegó la plata." : kind === "payment" ? "Elige qué deuda pagaste y de qué cuenta salió la plata." : kind === "transfer" ? "Elige de qué cuenta sale y a cuál llega." : "Elige de dónde salió la plata: tu cuenta, el efectivo o tu tarjeta de crédito."} La fecha queda en hoy.
            </GuideTip>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              Fecha
              <DateField name="occurred_on" defaultValue={tx?.occurred_on ?? draft?.date ?? today} max={today} required />
              <Review on={Boolean(draft?.unsure.includes("date"))}>No entendí la fecha: quedó hoy.</Review>
            </label>
            {/* key: the option list changes with the kind, so the select starts fresh */}
            {otherPays && <p className="self-end text-sm text-ink-2">Como pagó otra persona, tus cuentas no se mueven.</p>}
            {!otherPays && (
            // A transfer reads «sale de» first, then «llega a».
            <label className="field" key={kind} style={kind === "transfer" ? { order: 1 } : undefined}>
              {kind === "payment"
                ? "Deuda que pagas"
                : kind === "income"
                  ? "Cuenta que recibe"
                  : kind === "transfer"
                    ? "Llega a"
                    : "Con qué pagaste"}
              <SelectField name="account_id" options={accountOptions(targets)} value={chosen.target} onChange={(target) => pick({ target })} required />
              <Review on={review("account") && !picked}>{dictated?.account ? "Revisa la cuenta." : "Elige la cuenta: no la entendí."}</Review>
            </label>
            )}
            {kind === "payment" && (
              <label className="field">
                Sale de
                <SelectField
                  name="source_account_id"
                  options={[{ value: "", label: "Otra fuente (no registrada)" }, ...accountOptions(savings)]}
                  value={chosen.source}
                  onChange={(source) => pick({ source })}
                />
                <Review on={review("source") && !picked}>Revisa de dónde salió la plata.</Review>
              </label>
            )}
            {kind === "transfer" && (
              <label className="field">
                Sale de
                <SelectField name="source_account_id" options={accountOptions(savings)} value={chosen.source} onChange={(source) => pick({ source })} required />
                <Review on={review("source") && !picked}>Revisa de dónde salió la plata.</Review>
              </label>
            )}
            {(twoForeign || sameAccount) && (
              <p role="alert" className="alert sm:col-span-2">
                {sameAccount
                  ? "Elige dos cuentas distintas."
                  : "Entre dos monedas distintas del peso hazlo en dos traslados, pasando por una cuenta en pesos: así cada uno tiene su tasa."}
              </p>
            )}
            {kind === "expense" && (
              <label className="field">
                Categoría
                {/* A dictated expense without a clear category asks for one instead of falling into «Ocio». */}
                <CategoryField
                  name="category"
                  defaultValue={own?.category ?? (dictated ? (dictated.category ?? "") : "Ocio")}
                  required={Boolean(dictated && !dictated.category)}
                />
                <Review on={review("category")}>Elige la categoría.</Review>
              </label>
            )}
            <label className="field" style={kind === "transfer" ? { order: 2 } : undefined}>
              Nota
              <input
                className="input"
                name="description"
                placeholder="Opcional"
                defaultValue={tx?.description ?? draft?.note ?? ""}
              />
            </label>
          </div>
          {sharedReady && kind === "expense" &&
            (editing ? (
              <Link href={`/compartidos?dividir=${tx!.id}`} className="self-start text-sm font-semibold text-brand">
                Dividir este gasto
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  className="chip self-start"
                  aria-pressed={split}
                  onClick={() => {
                    setSplit(!split);
                    setDividing(null);
                  }}
                >
                  {split ? "✓ " : ""}Con alguien más
                </button>
                {split && <SplitWith value={dividing} onChange={setDividing} amount={amount} onOpenSplit={() => setSplitting(true)} preset={dictated?.split ?? undefined} />}
                {split && <Review on={review("split")}>{dictated?.split ? "Revisa quién pagó y cómo se divide." : "Elige con quién lo divides: no lo entendí."}</Review>}
              </>
            ))}
          {(invalid ?? state.error) && (
            <p role="alert" className="alert">
              {invalid ?? state.error}
            </p>
          )}
          {state.message && (
            <p role="status" className="text-sm text-ink-2">
              {state.message}
            </p>
          )}
          {divides && dividing && amount > 0 && !draftShares(dividing.draft, amount) ? (
            <p role="alert" className="alert">
              La división no cuadra con el monto: tócala para revisarla.
            </p>
          ) : (
            <>
            {guide && <GuideTip n={4}>Toca «Registrar»: el saldo de esa cuenta se mueve solo.</GuideTip>}
            <SubmitButton className="btn self-start" disabled={(divides && !dividing) || Boolean(twoForeign) || sameAccount}>{editing ? "Guardar cambios" : "Registrar"}</SubmitButton>
            </>
          )}
        </>
      )}
      </div>
    </form>
  );
}
