"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./icons";
import { Sheet } from "./modal";

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const seenKey = (userId: string) => `guaca:wallet-promo:${userId}`;

/**
 * A one-time notice, on iPhone only, for people without a Wallet token: the shortcut now installs with one
 * tap. Shown once (either button counts) and never on top of another open sheet.
 */
export function WalletPromo({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(seenKey(userId)) === "visto";
    } catch {}
    if (seen || !isIOS()) return;
    const timer = setTimeout(() => {
      if (!document.querySelector("dialog[open]")) setOpen(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [userId]);

  const markSeen = useCallback(() => {
    try {
      localStorage.setItem(seenKey(userId), "visto");
    } catch {}
  }, [userId]);
  const onClose = useCallback(() => {
    markSeen();
    setOpen(false);
  }, [markSeen]);

  return (
    <Sheet open={open} onClose={onClose} title="Ahora es más fácil">
      <div className="flex flex-col gap-4" data-wallet-promo>
        <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-2xl bg-brand/12 text-brand">
          <Icon name="card" className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold text-ink">Registra tus pagos con Apple Pay</h3>
          <p className="text-ink-2">
            Guaca puede anotar sola cada pago que hagas con Apple Pay. Antes había que armar el atajo paso a paso; ahora lo instalas con un toque y solo pegas tu
            token.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/ajustes#wallet" className="btn" onClick={markSeen}>
            Ver cómo configurarlo
          </Link>
          <button type="button" className="btn-quiet" onClick={() => setOpen(false)}>
            Ahora no
          </button>
        </div>
      </div>
    </Sheet>
  );
}
