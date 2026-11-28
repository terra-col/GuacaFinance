"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import type { AccountKind } from "@/lib/finance";
import { AccountForm } from "./account-form";
import { Modal, useCloseModal } from "./modal";

export interface GuacaTasks {
  sueldo: boolean;
  fijos: boolean;
  tarjetas: boolean;
  prestamos: boolean;
  wallet: boolean;
}

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

function Row({ done, title, text }: { done: boolean; title: string; text: string }) {
  return (
    <span className="flex w-full items-center gap-3 text-left">
      {done ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-savings text-on-brand" aria-label="Listo">
          <Icon name="check" className="size-4" strokeWidth={2.6} />
        </span>
      ) : (
        <span className="size-7 shrink-0 rounded-full border-2 border-dashed border-line-strong" aria-label="Pendiente" />
      )}
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${done ? "text-ink-3 line-through decoration-1" : "text-ink"}`}>{title}</span>
        <span className="block text-sm text-ink-3">{text}</span>
      </span>
      {!done && <Icon name="chevron" className="size-5 shrink-0 text-ink-3" />}
    </span>
  );
}

const ROW = "w-full rounded-2xl px-2 py-2.5 transition-colors hover:bg-ink/5";

/** A card or a loan, straight from the task: the account form fixed on that kind; closes on save. */
function AccountTask({ kind, today }: { kind: AccountKind; today: string }) {
  const close = useCloseModal();
  return <AccountForm today={today} initialKind={kind} kinds={[kind]} onSaved={close} />;
}

/**
 * «Completa tu guaca»: the short guided start after the first account. Five one-minute tasks, each
 * teaching Inicio something new; they tick themselves from the person's real data (Wallet: a token
 * exists). Hidden for now from this phone with «Ocultar por ahora»; when all five are done it says
 * «¡Guaca completa!» once and leaves.
 */
export function CompleteGuaca({
  userId,
  today,
  tasks,
  forms,
}: {
  userId: string;
  today: string;
  tasks: GuacaTasks;
  /** The income and fixed-payment forms, rendered by the page (they need its data). */
  forms: { sueldo: React.ReactNode; fijos: React.ReactNode };
}) {
  const done = Object.values(tasks).filter(Boolean).length;
  // Wallet is a bonus (it needs an iPhone): the guaca is complete with the four kinds of data.
  const all = tasks.sueldo && tasks.fijos && tasks.tarjetas && tasks.prestamos;
  const hideKey = `guaca:completa:${userId}`;
  const [view, setView] = useState<"hidden" | "card" | "party">("hidden");

  useEffect(() => {
    // "vista": the card was shown here; "oculta": hidden for now; "listo": done and celebrated.
    const seen = read(hideKey);
    let next: "hidden" | "card" | "party" = "card";
    if (all) {
      // Only someone who watched the card fill up gets «¡Guaca completa!»; whoever already had it all never sees it.
      next = seen === "vista" ? "party" : "hidden";
      write(hideKey, "listo");
    } else if (seen === "oculta" || seen === "listo") next = "hidden";
    else write(hideKey, "vista");
    const id = requestAnimationFrame(() => setView(next));
    return () => cancelAnimationFrame(id);
  }, [all, hideKey]);

  if (view === "hidden") return null;

  if (view === "party") {
    return (
      <section className="card rise flex items-center gap-4" aria-label="Guaca completa">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-savings/15 text-savings">
          <Icon name="done" className="size-8" />
        </span>
        <div className="flex-1">
          <h2 className="display text-2xl">¡Guaca completa!</h2>
          <p className="text-sm text-ink-2">Ya tienes sueldo, pagos, tarjetas y préstamos. Ahora Inicio te avisa antes de que algo venza.</p>
        </div>
        <button type="button" className="btn-quiet size-10 shrink-0 p-0" aria-label="Cerrar" onClick={() => setView("hidden")}>
          <Icon name="close" className="size-5" />
        </button>
      </section>
    );
  }

  const off = (263.89 * (1 - done / 5)).toFixed(1);
  const rows: { key: keyof Omit<GuacaTasks, "wallet">; title: string; text: string; modal: string }[] = [
    { key: "sueldo", title: "Tu sueldo", text: "Desbloquea «Tu mes» y lo que te queda libre", modal: "Tu sueldo" },
    { key: "fijos", title: "Tus pagos fijos", text: "Te avisamos antes de que venzan", modal: "Nuevo pago fijo" },
    { key: "tarjetas", title: "Tus tarjetas", text: "Cupo usado y fecha de pago", modal: "Nueva tarjeta" },
    { key: "prestamos", title: "Tus préstamos", text: "Cuánto falta y cuándo terminas", modal: "Nuevo préstamo" },
  ];

  return (
    <section className="card rise flex flex-col gap-3" aria-labelledby="completa-title">
      <div className="flex items-center gap-4">
        <svg width="64" height="64" viewBox="0 0 100 100" role="img" aria-label={`${done} de 5 listas`} className="shrink-0">
          <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="11" className="text-ink/10" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="var(--brand-2)"
            strokeWidth="11"
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
            style={{ strokeDasharray: 263.89, strokeDashoffset: off, transition: "stroke-dashoffset .6s cubic-bezier(.34,1.56,.64,1)" }}
          />
          <text x="50" y="58" textAnchor="middle" className="fill-ink font-display text-[24px] font-extrabold">
            {done}/5
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <h2 id="completa-title" className="display text-2xl">
            Completa tu guaca
          </h2>
          <p className="text-sm text-ink-2">Tandas de un minuto. Cada una le enseña algo nuevo a tu Inicio.</p>
        </div>
      </div>
      <div className="flex flex-col">
        {rows.map((r) =>
          tasks[r.key] ? (
            <div key={r.key} className={ROW}>
              <Row done title={r.title} text={r.text} />
            </div>
          ) : (
            <Modal key={r.key} title={r.modal} label={<Row done={false} title={r.title} text={r.text} />} buttonClass={ROW}>
              {r.key === "tarjetas" ? <AccountTask kind="credit_card" today={today} /> : r.key === "prestamos" ? <AccountTask kind="loan" today={today} /> : forms[r.key]}
            </Modal>
          ),
        )}
        {tasks.wallet ? (
          <div className={ROW}>
            <Row done title="Registrar sin escribir" text="Apple Wallet manda tus compras solas" />
          </div>
        ) : (
          <Link href="/ajustes#wallet" className={`${ROW} block`}>
            <Row done={false} title="Registrar sin escribir" text="Apple Wallet manda tus compras solas" />
          </Link>
        )}
      </div>
      <button
        type="button"
        className="self-start px-2 text-sm font-semibold text-ink-3 hover:text-ink"
        onClick={() => {
          write(hideKey, "oculta");
          setView("hidden");
        }}
      >
        Ocultar por ahora
      </button>
    </section>
  );
}
