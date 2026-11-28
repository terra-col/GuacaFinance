"use client";

import { useEffect } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { APP_NAME } from "@/lib/brand";
import { CoinDrop } from "./coin-drop";

/**
 * Full-screen brand moment for the big jumps (signing in, signing out, a new password): the
 * app icon, where coins keep falling into the pot while the next screen is on its way.
 */
export function Splash({ text }: { text: string }) {
  // Into <body>: inside a glass card, backdrop-filter would trap a fixed overlay in the card.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="splash" role="status" aria-live="polite">
      <span aria-hidden="true" className="splash-mark">
        <CoinDrop loop className="size-[5.25rem]" />
      </span>
      <p className="font-display text-4xl font-extrabold lowercase tracking-[-0.02em]">{APP_NAME}</p>
      <p className="text-sm font-medium text-ink-2">{text}</p>
    </div>,
    document.body,
  );
}

/**
 * The splash while the surrounding form is being sent, and through the redirect that follows.
 * With `intent`, only when that button was the one pressed (Entrar, not Crear cuenta).
 */
export function FormSplash({ text, intent }: { text: string; intent?: string }) {
  const { pending, data } = useFormStatus();
  if (!pending || (intent && data?.get("intent") !== intent)) return null;
  return <Splash text={text} />;
}

/**
 * Inside the sign-out form: when it is sent, what this person kept on the device (the advisor's
 * saved conversations) is forgotten, so the next person on this browser does not see it.
 */
export function ForgetOnSignOut() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("form[data-sign-out]");
    const forget = () => {
      try {
        for (const key of Object.keys(localStorage)) if (key.startsWith("guaca-asesor-")) localStorage.removeItem(key);
      } catch {
        /* storage unavailable */
      }
    };
    form?.addEventListener("submit", forget);
    return () => form?.removeEventListener("submit", forget);
  }, []);
  return null;
}

/**
 * iOS Safari only shows :active styles when the page listens for touches. With this, every button
 * gives under the finger the moment it is touched instead of looking frozen.
 */
export function TouchFeedback() {
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);
  return null;
}
