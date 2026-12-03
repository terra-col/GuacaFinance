import Link from "next/link";
import type { CardNow } from "@/lib/card-cycle";
import { addDays, formatCOP, formatDate, monthName } from "@/lib/finance";

/** «15 nov»: the year is the current one, or the next at most. */
export const dayMonth = (date: string) => formatDate(date).slice(0, -5);

const purchasesText = (count: number, inInstalments: number) =>
  `${count} ${count === 1 ? "compra" : "compras"}${inInstalments ? `, ${inInstalments} a cuotas (cuenta su cuota)` : ""}`;

/** What the next payment of a card with a fixed value would be: the fixed value and the purchases. */
function NextPayment({ now }: { now: CardNow }) {
  const next = now.next!;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-2.5">
      <span className="min-w-0 text-sm">
        <span className="font-semibold">Tu pago del {dayMonth(next.due)}</span>
        <span className="block text-xs text-ink-3">
          <span className="num">Fijo {formatCOP(now.fixed!)}</span> + <span className="num">compras {formatCOP(next.spent)}</span>
          {next.closed ? ` hasta el corte del ${dayMonth(next.period.to)}` : ", y puede subir hasta el corte"}
        </span>
      </span>
      <span className="num shrink-0 text-right font-semibold">
        {formatCOP(next.total)}
        <span className="block text-xs font-normal text-ink-3">aprox.</span>
      </span>
    </div>
  );
}

/** The card's page: what was bought since the cut and what its next payment would be. */
export function CardSinceCut({ now, accountId, hasDueDay }: { now: CardNow; accountId: string; hasDueDay: boolean }) {
  const { period, spent, paysOn } = now;
  return (
    <section id="corte" className="card flex scroll-mt-4 flex-col gap-4" aria-labelledby="since-cut-title">
      <div>
        <h2 id="since-cut-title" className="display text-2xl">
          {period.byCut ? "Desde el corte" : `En lo que va de ${monthName(period.from.slice(0, 7))}`}
        </h2>
        <p className="text-sm text-ink-3">
          {period.byCut
            ? `Del ${dayMonth(period.from)} a hoy. El próximo corte es el ${dayMonth(period.to)}${paysOn ? ` y lo pagas el ${dayMonth(paysOn)}` : ""}.`
            : "Lo que llevas cargado a la tarjeta este mes."}
        </p>
      </div>
      <div>
        <p className="display num text-4xl">{formatCOP(spent.total)}</p>
        <p className="text-sm text-ink-2">{spent.count ? purchasesText(spent.count, spent.inInstalments) : "Sin compras todavía"}</p>
      </div>
      {now.next && <NextPayment now={now} />}
      {(!period.byCut || !hasDueDay) && (
        <p className="text-sm text-ink-3">
          Agrega {period.byCut ? "el día de pago" : "el día de corte"} en{" "}
          <Link href={`/cuentas/${accountId}#editar`} className="font-medium text-brand">
            Datos
          </Link>{" "}
          para saber en qué pago entran estas compras.
        </p>
      )}
    </section>
  );
}

/** The same, in one line of the card in Créditos. */
export function CardSinceCutRow({ now, accountId }: { now: CardNow; accountId: string }) {
  const { period, spent, paysOn, next } = now;
  return (
    <Link
      href={`/cuentas/${accountId}#corte`}
      className="flex items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-2.5 text-sm transition-colors hover:border-brand"
    >
      <span className="min-w-0">
        <span className="font-semibold">{period.byCut ? `Desde el corte del ${dayMonth(addDays(period.from, -1))}` : `En lo que va de ${monthName(period.from.slice(0, 7))}`}</span>
        <span className="block text-xs text-ink-3">
          {next ? (
            <>
              Pago del {dayMonth(next.due)}: <span className="num">unos {formatCOP(next.total)}</span>
            </>
          ) : paysOn ? (
            `Entra en el pago del ${dayMonth(paysOn)}`
          ) : (
            purchasesText(spent.count, spent.inInstalments)
          )}
        </span>
      </span>
      <span className="num shrink-0 text-right font-semibold">
        {formatCOP(spent.total)}
        <span className="block text-xs font-normal text-ink-3">en compras</span>
      </span>
    </Link>
  );
}
