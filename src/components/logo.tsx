import { APP_NAME } from "@/lib/brand";
import { GuacaMark } from "../../design/kit/logo";

/** The brand: the clay pot with the gold band and the falling coin, and «guaca» in lowercase. */
export function Logo({ size = "text-xl", compact = false }: { size?: string; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-[0.3em] font-display font-extrabold tracking-[-0.02em] ${size}`}>
      <GuacaMark className="size-[1.4em] shrink-0" />
      {/* In the header with five buttons, the narrowest phones keep only the mark. */}
      <span className={`lowercase ${compact ? "max-[379px]:sr-only" : ""}`}>{APP_NAME}</span>
    </span>
  );
}
