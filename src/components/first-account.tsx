"use client";

import { useActionState, useState } from "react";
import { saveAccount, type FormState } from "@/app/actions";
import { MoneyInput } from "./money-input";
import { SubmitButton } from "./submit-button";

/** The banks most people in Colombia start with; anything else is written in. */
export const BANKS = ["Bancolombia", "Nequi", "Davivienda", "Nu", "BBVA", "Banco de Bogotá"];

/**
 * Paso 2 de 4 of the guided start: the first account, with only what it takes to see a balance
 * (the bank and what is in it today). Everything else comes later from «Completa tu guaca».
 */
export function FirstAccount({ today }: { today: string }) {
  const [state, action] = useActionState<FormState, FormData>(saveAccount, {});
  const [bank, setBank] = useState<string>(BANKS[0]);
  const [other, setOther] = useState("");
  const name = bank === "Otro" ? other.trim() : bank;

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 pt-2">
      <div className="flex flex-col gap-2">
        <span className="pill pill-idea self-start">Paso 2 de 4</span>
        <h1 className="display text-3xl leading-tight">¿Cuánto tienes hoy en tu cuenta principal?</h1>
        <p className="text-ink-2">Con este dato ya ves tu balance. Lo demás lo agregas en un minuto, cuando quieras.</p>
      </div>
      <form action={action} className="card flex flex-col gap-5">
        <input type="hidden" name="kind" value="savings" />
        {/* Then the cards and loans (Paso 3 de 4). */}
        <input type="hidden" name="next" value="/?empezar=deudas" />
        <input type="hidden" name="opening_date" value={today} />
        <input type="hidden" name="name" value={name} />
        <input type="hidden" name="institution" value={bank === "Otro" ? other.trim() : bank} />
        <div className="field">
          Banco
          <div className="flex flex-wrap gap-2" role="group" aria-label="Banco">
            {[...BANKS, "Otro"].map((b) => (
              <button key={b} type="button" aria-pressed={bank === b} onClick={() => setBank(b)} className="chip">
                {b}
              </button>
            ))}
          </div>
          {bank === "Otro" && (
            <input className="input rise mt-1" value={other} onChange={(e) => setOther(e.target.value)} placeholder="Nombre del banco o la cuenta" maxLength={60} autoFocus required />
          )}
        </div>
        <label className="field">
          Saldo de hoy
          <MoneyInput name="opening_balance" placeholder="$ 0" />
        </label>
        {state.error && <p role="alert" className="alert">{state.error}</p>}
        <SubmitButton className="btn h-12 text-base">Listo, ver mi guaca</SubmitButton>
      </form>
    </section>
  );
}
