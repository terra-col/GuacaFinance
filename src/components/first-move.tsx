"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { openGuidedAdd } from "./quick-add";

const PAD = 8;

/** The «+» on phones, «Registrar movimiento» on computers: whichever is on screen. */
function findPlus(): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>('[data-tour="register"]')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/**
 * Paso 4 de 4 of the guided start: Inicio dims, a light breathes over the «+» and a card says
 * what it is for. Touching the light (or «Probar ahora») opens the sheet with each field
 * explained; «Saltar» leaves Inicio as it is. Either way the step is over.
 */
export function FirstMove() {
  const router = useRouter();
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [gone, setGone] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);

  // Follows the «+» every frame: Inicio streams in and the bar settles after a moment.
  useEffect(() => {
    if (gone) return;
    let frame = 0;
    const follow = () => {
      const now = findPlus()?.getBoundingClientRect() ?? null;
      setRect((old) => (old && now && old.x === now.x && old.y === now.y && old.width === now.width && old.height === now.height ? old : now));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [gone]);

  useEffect(() => {
    if (rect && !gone) primary.current?.focus({ preventScroll: true });
  }, [rect, gone]);

  const leave = useCallback(
    (open: boolean) => {
      setGone(true);
      if (open) openGuidedAdd();
      // Off the address: going back to Inicio later does not start the step again.
      router.replace("/", { scroll: false });
    },
    [router],
  );

  useEffect(() => {
    if (gone) return;
    const keys = (e: KeyboardEvent) => e.key === "Escape" && leave(false);
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [gone, leave]);

  if (gone || !rect) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(360, vw - 32);
  const left = Math.min(Math.max(16, rect.left + rect.width / 2 - width / 2), vw - width - 16);
  // The «+» sits low on phones and high on computers: the card goes on the other side.
  const place: React.CSSProperties = rect.top > vh / 2 ? { left, bottom: vh - rect.top + PAD + 16 } : { left, top: rect.bottom + PAD + 16 };
  const hole = { left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 };
  // Round around the «+» of phones, a rounded box around the wide button of computers.
  const shape = rect.width > rect.height * 1.3 ? "rounded-2xl" : "rounded-full";

  return createPortal(
    <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-labelledby="first-move-title" aria-describedby="first-move-text" data-first-move>
      <div aria-hidden="true" className={`tour-spot tour-spot-tap pointer-events-none fixed ${shape}`} style={hole} />
      {/* Around the light nothing answers; the light itself is the «+». */}
      <div className="fixed inset-x-0 top-0" style={{ height: Math.max(0, hole.top) }} />
      <div className="fixed inset-x-0 bottom-0" style={{ top: hole.top + hole.height }} />
      <div className="fixed left-0" style={{ top: hole.top, height: hole.height, width: Math.max(0, hole.left) }} />
      <div className="fixed right-0" style={{ top: hole.top, height: hole.height, left: hole.left + hole.width }} />
      <button type="button" aria-label="Registrar tu primer movimiento" className={`fixed ${shape}`} style={hole} onClick={() => leave(true)} data-first-move-plus />

      <div className="tour-card rise fixed rounded-3xl p-5" style={{ ...place, width }}>
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow num">Paso 4 de 4</p>
          <button type="button" onClick={() => leave(false)} className="text-sm font-medium text-ink-3 hover:text-ink">
            Saltar
          </button>
        </div>
        <h2 id="first-move-title" className="display mt-1 text-xl">
          Registra tu primer movimiento
        </h2>
        <p id="first-move-text" className="mt-1.5 text-sm text-ink-2">
          {shape === "rounded-full" ? "Toca el «+»" : "Toca «Registrar movimiento»"} cada vez que gastes, te llegue plata o pagues una tarjeta. Ahí dices cuánto fue y de qué cuenta o tarjeta salió.
        </p>
        <div className="mt-4 flex justify-end">
          <button ref={primary} type="button" onClick={() => leave(true)} className="btn h-10 px-5 text-sm">
            Probar ahora
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
