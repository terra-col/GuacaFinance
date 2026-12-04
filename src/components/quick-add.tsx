"use client";

import { useCallback, useEffect, useState } from "react";
import type { Account } from "@/lib/finance";
import { CoinDrop } from "./coin-drop";
import { useDictation, type DictationOutcome } from "./dictation";
import { Icon } from "./icons";
import { Sheet } from "./modal";
import { RecurringTickForm, tickAsMovement } from "./recurring-tick";
import { TxForm } from "./tx-form";

const OPEN_EVENT = "quick-add";
const GUIDE_EVENT = "quick-add-guide";

/** Opens the «Nuevo movimiento» sheet from anywhere; with a dictation, filled in from it. */
export function openQuickAdd(dictated?: DictationOutcome) {
  window.dispatchEvent(new CustomEvent<DictationOutcome | undefined>(OPEN_EVENT, { detail: dictated }));
}

/** The first movement of the guided start: the same sheet, with each field explained in order. */
export function openGuidedAdd() {
  window.dispatchEvent(new Event(GUIDE_EVENT));
}

/**
 * The «Registrar» sheet, available on every screen: the «+» in the middle of the
 * tab bar on phones, a header button on wide screens, and any link to #nuevo.
 * Holding the «+» down dictates a movement; the sheet opens with it filled in.
 */
export function QuickAdd({ accounts, today, voice = false }: { accounts: Pick<Account, "id" | "name" | "kind" | "favorite" | "currency">[]; today: string; voice?: boolean }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [dictated, setDictated] = useState<DictationOutcome | null>(null);
  const [guide, setGuide] = useState(false);

  const show = useCallback((outcome?: DictationOutcome | null, guided = false) => {
    setDictated(outcome ?? null);
    setGuide(guided);
    setRound((r) => r + 1);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  // Dictating from inside the sheet: the form starts again with what was said.
  const { phase: voicePhase, start: startVoice, stop: stopVoice, follow } = useDictation((outcome) => show(outcome.hint ? { problem: outcome.hint } : outcome));
  const listening = voicePhase === "starting" || voicePhase === "listening";

  useEffect(() => {
    // Old links and the home-screen shortcut point at #nuevo.
    const fromHash = () => {
      if (window.location.hash !== "#nuevo") return;
      history.replaceState(null, "", window.location.pathname + window.location.search);
      show();
    };
    const fromEvent = (e: Event) => show((e as CustomEvent<DictationOutcome | undefined>).detail);
    const guided = () => show(null, true);
    const id = requestAnimationFrame(fromHash);
    window.addEventListener(OPEN_EVENT, fromEvent);
    window.addEventListener(GUIDE_EVENT, guided);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener(OPEN_EVENT, fromEvent);
      window.removeEventListener(GUIDE_EVENT, guided);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [show]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Closing the sheet mid-note throws the note away.
  useEffect(() => {
    if (!open) stopVoice(false);
  }, [open, stopVoice]);

  return (
    <>
      <Sheet open={open} onClose={close} title={dictated?.tick ? (dictated.tick.draft.type === "income" ? "Ingreso fijo" : "Pago fijo") : guide ? "Tu primer movimiento" : "Nuevo movimiento"}>
        {accounts.length === 0 ? (
          <p className="text-sm text-ink-2">Primero agrega una cuenta en Inicio: el movimiento necesita de dónde sale o a dónde llega la plata.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {voice && !guide && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  className="btn-soft h-11 gap-2 rounded-2xl px-4 text-sm"
                  data-dictate
                  disabled={voicePhase === "thinking"}
                  aria-pressed={listening}
                  onClick={() => (listening ? stopVoice(true) : void startVoice())}
                >
                  {voicePhase === "thinking" ? (
                    <span className="spinner size-4" aria-hidden="true" />
                  ) : (
                    <span ref={follow} className={listening ? "voice-dot" : undefined}>
                      <Icon name="mic" className="size-5" />
                    </span>
                  )}
                  {voicePhase === "thinking" ? "Entendiendo…" : listening ? "Terminar" : "Dictar"}
                </button>
                <span className="text-sm text-ink-2" role="status">
                  {listening ? (
                    "Escuchando. Di qué pasó, cuánto y con qué cuenta."
                  ) : (
                    // The «+» of the tab bar is on phones and tablets only.
                    <span className="lg:hidden">O mantén oprimido el + y habla.</span>
                  )}
                </span>
              </div>
            )}
            {dictated?.heard && (
              <p className="heard" data-heard>
                <Icon name="mic" className="size-4 shrink-0 text-ink-3" />
                <span>
                  Escuché: <q>{dictated.heard}</q>
                </span>
              </p>
            )}
            {dictated?.problem && (
              <p role="alert" className="alert">
                {dictated.problem}
              </p>
            )}
            {dictated?.tick ? (
              <RecurringTickForm
                key={round}
                tick={dictated.tick}
                accounts={accounts}
                today={today}
                onDone={(message) => {
                  setOpen(false);
                  setToast(message);
                }}
                // Not that bill or income: the same words as a movement.
                onNotThis={() => show({ heard: dictated.heard, draft: tickAsMovement(dictated.tick!) })}
              />
            ) : (
              <TxForm
                key={round}
                accounts={accounts}
                today={today}
                draft={dictated?.draft ?? undefined}
                guide={guide}
                onDone={(message) => {
                  setOpen(false);
                  setToast(guide ? "Listo: así registras cada movimiento." : message);
                }}
              />
            )}
          </div>
        )}
      </Sheet>

      {toast && (
        <p role="status" className="card rise fixed bottom-[calc(9.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap py-2.5 pl-3 pr-5 text-sm font-semibold sm:py-3 lg:bottom-8">
          <CoinDrop className="size-9" />
          {toast}
        </p>
      )}
    </>
  );
}

/** The same action in the header on wide screens. */
export function QuickAddButton() {
  return (
    <button type="button" onClick={() => openQuickAdd()} data-tour="register" className="btn register hidden h-10 gap-1.5 rounded-xl px-4 text-sm lg:inline-flex">
      <span aria-hidden="true" className="text-lg leading-none">
        +
      </span>
      Registrar movimiento
    </button>
  );
}

/** A visible «Nuevo movimiento» on the Movimientos screen, for every screen size. */
export function NewMovementButton() {
  return (
    <button type="button" onClick={() => openQuickAdd()} className="btn-soft h-12 gap-2 rounded-2xl px-5 text-base">
      <span aria-hidden="true" className="text-xl leading-none">
        +
      </span>
      Nuevo
    </button>
  );
}
