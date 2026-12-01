"use client";

import { useActionState } from "react";
import { createToken, type FormState } from "@/app/actions";
import { SubmitButton } from "./submit-button";
import { CopyField } from "./copy-button";

/** Creates a token and shows it once. `render` turns the raw token into what the user copies. */
export function TokenCard({ kind, exists, origin }: { kind: "wallet" | "calendar"; exists: boolean; origin: string }) {
  const [state, action] = useActionState<FormState, FormData>(createToken, {});
  // The wallet one is copied ready to paste in the Shortcut header, «Bearer » included.
  const value = state.token ? (kind === "calendar" ? `${origin}/api/calendar/${state.token}.ics` : `Bearer ${state.token}`) : null;
  return (
    <div className="flex flex-col gap-3">
      {value ? (
        <>
          <p className="text-sm text-ink-2">
            {kind === "calendar" ? "Tu dirección de calendario" : "Tu token, listo para pegar (ya incluye «Bearer»)"}. Cópialo ahora: no se vuelve a mostrar.
          </p>
          <CopyField value={value} />
        </>
      ) : (
        <p className="text-sm text-ink-3">{exists ? "Ya hay uno activo. Si generas otro, el anterior deja de funcionar." : "Todavía no has generado uno."}</p>
      )}
      {state.error && <p role="alert" className="alert">{state.error}</p>}
      <form action={action}>
        <input type="hidden" name="kind" value={kind} />
        <SubmitButton className={exists || value ? "btn-quiet" : "btn"}>{exists || value ? "Generar uno nuevo" : "Generar"}</SubmitButton>
      </form>
    </div>
  );
}
