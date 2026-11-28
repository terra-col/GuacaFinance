"use client";

import { useEffect, useState } from "react";
import { formatMain, type MainCurrency } from "@/lib/currency";

const ROLL_MS = 600;
const STEP_MS = 30;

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

/**
 * A total that rolls (manual de marca · Movimiento 4): when it differs from the last time this phone
 * showed it, only the digits that changed roll to their new value, right to left, 30 ms apart.
 * The first visit, Modo privado and reduced motion show the value as it is. The real text is always
 * there for screen readers; the rolling columns are decoration and leave the page after 0.6 s.
 */
export function RollingNumber({ value, main, storageKey }: { value: number; main: MainCurrency; storageKey: string }) {
  const text = formatMain(value, main);
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const key = `guaca:${storageKey}:${main.code}`;
    const before = read(key);
    write(key, text);
    const still =
      !before ||
      before === text ||
      document.documentElement.dataset.privacy === "on" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return;
    const start = requestAnimationFrame(() => setFrom(before));
    const end = setTimeout(() => setFrom(null), ROLL_MS + text.length * STEP_MS + 80);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(end);
    };
  }, [text, main.code, storageKey]);

  if (from === null) return <>{text}</>;

  // Line the old text up with the new one from the right; a digit rolls only where both have one.
  const old = from.padStart(text.length, " ").slice(-text.length);
  return (
    <>
      <span aria-hidden="true">
        {[...text].map((ch, i) => {
          const was = old[i];
          if (!/\d/.test(ch) || !/\d/.test(was) || was === ch) return <span key={i}>{ch}</span>;
          const place = text.length - 1 - i;
          return (
            <span key={i} className="roll-col">
              <span className="roll-stack" style={{ "--from": was, "--to": ch, animationDelay: `${place * STEP_MS}ms` } as React.CSSProperties}>
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
