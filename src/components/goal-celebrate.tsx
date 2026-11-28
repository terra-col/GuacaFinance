"use client";

import { useEffect, useState } from "react";

const SPARKS = [
  { x: "-46px", y: "-38px", color: "#fff3c4" },
  { x: "48px", y: "-34px", color: "#ffc23a" },
  { x: "-54px", y: "10px", color: "#ffc23a" },
  { x: "54px", y: "12px", color: "#fff3c4" },
  { x: "-20px", y: "-56px", color: "#ff9a3d" },
  { x: "24px", y: "-56px", color: "#fff3c4" },
];

/**
 * Meta cumplida (manual de marca · Movimiento 7): the goal's icon jumps, a gold halo opens and
 * sparks fly, once, the first time this phone sees the goal reached after having seen it open.
 * Goals already reached before never celebrate; reduced motion shows nothing.
 */
export function GoalCelebrate({ id, done, children }: { id: string; done: boolean; children: React.ReactNode }) {
  const [party, setParty] = useState(false);

  useEffect(() => {
    const key = `guaca:goal:${id}`;
    let before: string | null = null;
    try {
      before = localStorage.getItem(key);
      localStorage.setItem(key, done ? "done" : "open");
    } catch {}
    if (!(done && before === "open") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = requestAnimationFrame(() => setParty(true));
    const end = setTimeout(() => setParty(false), 1500);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(end);
    };
  }, [id, done]);

  return (
    <span className="relative inline-flex shrink-0">
      {party && <span aria-hidden="true" className="goal-halo pointer-events-none absolute -inset-5 rounded-full" />}
      <span className={party ? "goal-jump relative" : "relative"}>{children}</span>
      {party &&
        SPARKS.map((s, i) => (
          <svg
            key={i}
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="goal-spark pointer-events-none absolute left-1/2 top-1/2 -ml-[7px] -mt-[7px] size-3.5"
            style={{ "--x": s.x, "--y": s.y } as React.CSSProperties}
          >
            <path d="M12 2l2 7 7 3-7 2-2 8-2-8-7-2 7-3z" fill={s.color} />
          </svg>
        ))}
    </span>
  );
}
