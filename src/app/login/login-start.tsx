"use client";

import { useState } from "react";
import { WELCOME_COOKIE } from "@/lib/welcome";
import { LoginForm } from "./login-form";

/**
 * The first screen of the guided start, the first time a device opens Guaca: what it is in two lines,
 * then «Crear mi guaca» (Paso 1 de 4) or «Ya tengo cuenta».
 */
export function LoginStart({ welcome, startWithSignup, phoneLogin }: { welcome: boolean; startWithSignup: boolean; phoneLogin: boolean }) {
  const [step, setStep] = useState<"welcome" | "login" | "signup">(welcome ? "welcome" : startWithSignup ? "signup" : "login");

  if (step !== "welcome") return <LoginForm key={step} startWithSignup={step === "signup"} phoneLogin={phoneLogin} />;

  const choose = (next: "login" | "signup") => {
    document.cookie = `${WELCOME_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
    setStep(next);
  };
  return (
    <section className="card rise flex flex-col gap-5 text-center">
      <p className="text-balance text-ink-2">Cuentas, tarjetas y pagos del mes en un solo lugar. Empiezas con un dato y en un minuto ya sabes cómo vas.</p>
      <div className="flex flex-col gap-2">
        <button type="button" className="btn h-12 text-base" onClick={() => choose("signup")}>
          Crear mi guaca
        </button>
        <button type="button" className="btn-quiet h-12 text-base" onClick={() => choose("login")}>
          Ya tengo cuenta
        </button>
      </div>
    </section>
  );
}
