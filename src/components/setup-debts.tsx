"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveAccount, type FormState } from "@/app/actions";
import { Icon, KIND_ICON } from "./icons";
import { BANKS } from "./first-account";
import { MoneyInput } from "./money-input";
import { SubmitButton } from "./submit-button";

type DebtKind = "credit_card" | "loan";

const KINDS: { kind: DebtKind; tone: string; label: string; hint: string }[] = [
  { kind: "credit_card", tone: "tone-brand", label: "Tarjeta de crédito", hint: "Visa, Mastercard, Amex" },
  { kind: "loan", tone: "tone-owe", label: "Préstamo o crédito", hint: "Libre inversión, vehículo, vivienda" },
];

/** The form for one card or loan: only what Inicio needs to warn before each payment. */
function DebtForm({ kind, today, onSaved }: { kind: DebtKind; today: string; onSaved: (name: string) => void }) {
  const [bank, setBank] = useState<string>(BANKS[0]);
  const [other, setOther] = useState("");
  const institution = bank === "Otro" ? other.trim() : bank;
  const card = kind === "credit_card";
  const name = institution ? `${card ? "Tarjeta" : "Crédito"} ${institution}` : "";
  const [state, action] = useActionState<FormState, FormData>(async (prev: FormState, form: FormData) => {
    const result = await saveAccount(prev, form);
    if (!result.error) onSaved(name);
    return result;
  }, {});

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="opening_date" value={today} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="institution" value={institution} />
      <div className="field">
        {card ? "¿De qué banco es?" : "¿Con qué banco o entidad?"}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Banco">
          {[...BANKS, "Otro"].map((b) => (
            <button key={b} type="button" aria-pressed={bank === b} onClick={() => setBank(b)} className="chip">
              {b}
            </button>
          ))}
        </div>
        {bank === "Otro" && <input className="input rise mt-1" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Nombre del banco o la entidad" maxLength={50} autoFocus required />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field">
          ¿Cuánto debes hoy?
          <MoneyInput name="opening_balance" placeholder="$ 0" required />
        </label>
        {card ? (
          <label className="field">
            Cupo total (opcional)
            <MoneyInput name="credit_limit" placeholder="$ 0" />
          </label>
        ) : (
          <label className="field">
            Cuota mensual (opcional)
            <MoneyInput name="monthly_payment" placeholder="$ 0" />
          </label>
        )}
        <label className="field">
          Día de pago (opcional)
          <input className="input" type="number" name="due_day" min={1} max={31} inputMode="numeric" placeholder="Del 1 al 31" />
        </label>
      </div>
      {state.error && (
        <p role="alert" className="alert">
          {state.error}
        </p>
      )}
      <SubmitButton className="btn h-12 text-base">{card ? "Agregar tarjeta" : "Agregar préstamo"}</SubmitButton>
    </form>
  );
}

/**
 * Paso 3 de 4 of the guided start: the cards and loans, right after the main account. Each one
 * takes a bank and what is owed today (the cupo, the instalment and the day are optional); as many
 * as there are, or none: «No tengo, saltar» goes on to the first movement.
 */
export function SetupDebts({ today, added }: { today: string; added: { id: string; name: string; kind: DebtKind }[] }) {
  const [kind, setKind] = useState<DebtKind>("credit_card");
  const [round, setRound] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 pt-2" aria-labelledby="debts-title">
      <div className="flex flex-col gap-2">
        <span className="pill pill-idea self-start">Paso 3 de 4</span>
        <h1 id="debts-title" className="display text-3xl leading-tight">
          ¿Tienes tarjetas de crédito o préstamos?
        </h1>
        <p className="text-ink-2">Agrégalos con lo que debes hoy y Guaca te avisa antes de cada pago. Si no tienes, o prefieres después, sáltalo.</p>
      </div>

      {added.length > 0 && (
        <ul className="card flex flex-col gap-3 py-4" aria-label="Ya agregaste" data-setup-added>
          {added.map((a) => (
            <li key={a.id} className="flex items-center gap-3">
              <span className={`icon-tile ${a.kind === "loan" ? "tone-owe" : "tone-brand"}`}>
                <Icon name={KIND_ICON[a.kind]} />
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
              <Icon name="check" className="size-5 shrink-0 text-savings" />
              <span className="sr-only">Agregada</span>
            </li>
          ))}
        </ul>
      )}
      {saved && (
        <p role="status" className="-mt-2 text-sm font-medium text-ink-2">
          Listo: {saved} ya está en tu guaca. ¿Tienes otra?
        </p>
      )}

      <div className="card flex flex-col gap-5">
        <fieldset>
          <legend className="field mb-2">¿Qué quieres agregar?</legend>
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                aria-pressed={kind === k.kind}
                onClick={() => setKind(k.kind)}
                className="group flex flex-col items-start gap-1.5 rounded-2xl border border-line p-3 text-left transition hover:border-brand active:scale-[0.97] aria-pressed:border-brand aria-pressed:bg-brand/12"
              >
                <span className={`icon-tile ${k.tone}`}>
                  <Icon name={KIND_ICON[k.kind]} />
                </span>
                <span className="font-semibold">{k.label}</span>
                <span className="text-xs text-ink-3">{k.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <DebtForm
          key={`${kind}-${round}`}
          kind={kind}
          today={today}
          onSaved={(name) => {
            setSaved(name);
            setRound((r) => r + 1);
          }}
        />
      </div>

      <Link href="/?empezar=movimiento" replace className="btn-soft h-12 text-base" data-setup-next>
        {added.length > 0 ? "Seguir" : "No tengo, saltar"}
      </Link>
    </section>
  );
}
