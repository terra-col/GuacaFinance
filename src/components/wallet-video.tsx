"use client";

import { Icon } from "./icons";
import { Modal } from "./modal";

/** «Ver video de ejemplo»: the Wallet tutorial in a sheet; the video only loads when it is opened. */
export function WalletVideo({ src }: { src: string }) {
  return (
    <Modal
      title="Video: atajo de Wallet"
      buttonClass="btn-soft gap-2 self-start"
      label={
        <>
          <Icon name="play" className="size-4" /> Ver video de ejemplo
        </>
      }
    >
      <video src={src} controls autoPlay playsInline preload="metadata" className="mx-auto max-h-[70vh] w-auto max-w-full rounded-2xl bg-black" data-wallet-video />
    </Modal>
  );
}
