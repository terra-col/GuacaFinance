import { Carousel } from "./carousel";
import { CopyField } from "./copy-button";
import { Icon } from "./icons";
import { WALLET_SHORTCUT_URL, WALLET_VIDEO_URL } from "@/lib/brand";
import { WalletVideo } from "./wallet-video";

/*
 * The Apple Wallet setup (iOS 26) as a carousel of steps. Each step has a drawing of the iPhone screen
 * (simplified, in the app's colours, so it reads in both themes and does not age with every iOS
 * release) with what to tap highlighted, and the values to copy where they are needed.
 */

/** A simplified phone screen: status bar, title, content. */
function Phone({ title, back, children }: { title: string; back?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[14rem] rounded-[2.2rem] border-[6px] border-[#16132e] bg-bg p-2 shadow-lg ring-1 ring-white/10">
      <div className="flex items-center justify-between px-2 pb-1 text-[10px] font-semibold text-ink-2">
        <span className="num">9:41</span>
        <span className="h-3.5 w-14 rounded-full bg-[#16132e]" aria-hidden="true" />
        <span aria-hidden="true">●●●</span>
      </div>
      <div className="flex min-h-[18rem] flex-col gap-1.5 rounded-[1.5rem] bg-surface/80 p-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-brand">{back ? `‹ ${back}` : ""}</span>
        </div>
        <p className="text-sm font-bold leading-tight text-ink">{title}</p>
        {children}
      </div>
    </div>
  );
}

/** The spot to tap: a brand ring and a pulsing dot. */
function Tap() {
  return (
    <span aria-hidden="true" className="absolute -right-1 -top-1 flex size-3.5">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
      <span className="relative inline-flex size-3.5 rounded-full border-2 border-surface bg-brand" />
    </span>
  );
}

/** A row of an iOS list, optionally the one to tap. */
function Row({ icon, label, value, hi, tone = "bg-brand" }: { icon?: React.ReactNode; label: React.ReactNode; value?: React.ReactNode; hi?: boolean; tone?: string }) {
  return (
    <div className={`relative flex items-center gap-2 rounded-lg bg-bg/70 px-2 py-1.5 text-[11px] ${hi ? "ring-2 ring-brand" : ""}`}>
      {icon !== undefined && <span className={`flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] text-white ${tone}`}>{icon}</span>}
      <span className="min-w-0 flex-1 truncate text-ink">{label}</span>
      {value && <span className="shrink-0 text-ink-3">{value}</span>}
      {hi && <Tap />}
    </div>
  );
}

/** A variable chip, the blue pills Shortcuts uses for values that come from the payment. */
function Variable({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-brand/15 px-1.5 py-0.5 font-semibold text-brand">{children}</span>;
}

function Step({ n, total, title, children, phone }: { n: number; total: number; title: string; children: React.ReactNode; phone: React.ReactNode }) {
  return (
    <li className="rise flex w-[86%] shrink-0 snap-start flex-col gap-3 rounded-3xl border border-line bg-surface/60 p-4 sm:w-[21rem]" style={{ "--i": n } as React.CSSProperties}>
      <div className="flex items-center gap-2.5">
        <span className="fab flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">{n}</span>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-ink-3">
            Paso {n} de {total}
          </p>
          <h4 className="font-semibold leading-tight">{title}</h4>
        </div>
      </div>
      {phone}
      <div className="flex flex-col gap-2 text-sm text-ink-2">{children}</div>
    </li>
  );
}

/** A search field of the Shortcuts action list, already typed. */
function Search({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg bg-bg/70 px-2 py-1.5 text-[11px] text-ink-3">Buscar «{children}»</div>;
}

/** The trigger block every Wallet shortcut starts with. */
function Trigger() {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-bg/70 px-2 py-1.5 text-[11px] text-ink">
      <Icon name="card" className="size-3.5 shrink-0 text-ink-3" strokeWidth={2.2} />
      <span className="min-w-0 truncate">
        Al tocar <span className="font-semibold text-brand">cualquier tarjeta</span>
      </span>
    </div>
  );
}

/** The shortcut built by hand, step by step (folded under the quick setup). */
function ManualSteps({ origin }: { origin: string }) {
  const url = `${origin}/api/wallet`;
  const total = 9;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-xs text-ink-3">{total} pasos · desliza</p>
      <Carousel label="Pasos para configurar Apple Wallet">
        <Step
          n={1}
          total={total}
          title="Crea un atajo nuevo"
          phone={
            <Phone title="Atajos">
              <div className="grid grid-cols-2 gap-1.5" aria-hidden="true">
                <span className="h-8 rounded-lg bg-[var(--debt)]/60" />
                <span className="h-8 rounded-lg bg-[var(--savings)]/60" />
                <span className="h-8 rounded-lg bg-[var(--warn)]/60" />
                <span className="h-8 rounded-lg bg-brand/40" />
              </div>
              <div className="relative mx-auto mt-auto flex size-8 items-center justify-center rounded-full bg-brand/15 text-lg font-bold text-brand ring-2 ring-brand">
                +
                <Tap />
              </div>
            </Phone>
          }
        >
          <p>
            En el iPhone abre la app <strong className="text-ink">Atajos</strong> y toca <strong className="text-ink">«+»</strong> para crear un atajo nuevo.
          </p>
        </Step>

        <Step
          n={2}
          total={total}
          title="Elige la automatización de Wallet"
          phone={
            <Phone title="Nuevo atajo" back="Atrás">
              <Search>Wallet</Search>
              <p className="pt-1 text-[10px] font-semibold text-ink-3">Automatización</p>
              <Row icon={<Icon name="card" className="size-3.5" strokeWidth={2.2} />} label="Wallet · al tocar una tarjeta" hi tone="bg-[#16132e]" />
            </Phone>
          }
        >
          <p>
            Busca <strong className="text-ink">Wallet</strong> y, en la sección <strong className="text-ink">Automatización</strong>, elige la de Wallet que se activa al tocar
            una tarjeta o pase. Así el atajo corre cada vez que pagas. Si arriba dice que la automatización está desactivada, toca la flechita del disparador y
            activa «Automatización».
          </p>
          <p className="text-xs text-ink-3">Si tu iPhone está en inglés dice «When I tap a Wallet Card or Pass».</p>
        </Step>

        <Step
          n={3}
          total={total}
          title="Acción «Obtener contenido de URL»"
          phone={
            <Phone title="Nuevo atajo" back="Atrás">
              <Trigger />
              <Search>URL</Search>
              <Row icon={<Icon name="income" className="size-3.5" strokeWidth={2.2} />} label="Obtener contenido de URL" hi />
              <Row icon="" label="Expandir URL" tone="bg-ink-3" />
            </Phone>
          }
        >
          <p>
            Busca <strong className="text-ink">URL</strong> y elige <strong className="text-ink">«Obtener contenido de URL»</strong>. Toca «URL» en la acción y pega esta
            dirección:
          </p>
          <CopyField value={url} />
        </Step>

        <Step
          n={4}
          total={total}
          title="Método POST"
          phone={
            <Phone title="Nuevo atajo" back="Atrás">
              <Trigger />
              <div className="flex flex-col gap-1 rounded-lg bg-bg/70 p-2 text-[11px]">
                <p className="text-ink">
                  Obtener contenido de <Variable>{origin.replace(/^https?:\/\//, "").slice(0, 16)}…</Variable> <span className="text-brand">⌄</span>
                </p>
              </div>
              <Row label="Método" value={<span className="font-semibold text-brand">POST</span>} hi />
              <Row label="Encabezados" value="›" />
              <Row label="Cuerpo de la solicitud" value="›" />
            </Phone>
          }
        >
          <p>
            Toca la flechita de la acción para ver sus opciones y cambia el <strong className="text-ink">Método</strong> a <strong className="text-ink">POST</strong>.
          </p>
        </Step>

        <Step
          n={5}
          total={total}
          title="Encabezado con tu token"
          phone={
            <Phone title="Encabezados">
              <div className="relative flex flex-col gap-1 rounded-lg bg-bg/70 p-2 text-[11px] ring-2 ring-brand">
                <span className="text-ink-3">Clave</span>
                <span className="font-semibold text-ink">Authorization</span>
                <span className="text-ink-3">Texto</span>
                <span className="font-semibold text-ink">Bearer k3Jx…9Qa</span>
                <Tap />
              </div>
              <span className="text-[11px] font-medium text-brand">+ Agregar nuevo encabezado</span>
            </Phone>
          }
        >
          <p>
            En <strong className="text-ink">Encabezados</strong> toca «Agregar nuevo encabezado». En la clave escribe:
          </p>
          <CopyField value="Authorization" />
          <p>
            Ahora vuelve aquí, toca <strong className="text-ink">«Generar»</strong> arriba en esta sección y copia el token: solo se muestra una vez. Pégalo en el texto del
            encabezado tal cual; ya incluye la palabra <code>Bearer</code>.
          </p>
        </Step>

        <Step
          n={6}
          total={total}
          title="Cuerpo JSON con los datos del pago"
          phone={
            <Phone title="Cuerpo de la solicitud">
              <Row label="Tipo" value={<span className="font-semibold text-brand">JSON</span>} />
              <Row label={<code>card</code>} value={<Variable>Tarjeta o pase</Variable>} hi />
              <Row label={<code>merchant</code>} value={<Variable>Comercio</Variable>} />
              <Row label={<code>amount</code>} value={<Variable>Importe</Variable>} />
            </Phone>
          }
        >
          <p>
            En <strong className="text-ink">Cuerpo de la solicitud</strong> deja <strong className="text-ink">JSON</strong> y agrega tres campos de tipo{" "}
            <strong className="text-ink">Texto</strong>:
          </p>
          <ul className="flex flex-col gap-1 text-xs">
            <li>
              <code>card</code> → toca el valor, elige «Seleccionar variable» y luego <Variable>Transacción</Variable>; toca esa variable y elige «Tarjeta o pase»
            </li>
            <li>
              <code>merchant</code> → lo mismo, con «Comercio»
            </li>
            <li>
              <code>amount</code> → lo mismo, con «Importe»
            </li>
          </ul>
          <p className="text-xs text-ink-3">Los nombres van en minúscula, exactamente así.</p>
        </Step>

        <Step
          n={7}
          total={total}
          title="Ponle nombre"
          phone={
            <Phone title="Renombrar">
              <div className="relative rounded-lg bg-bg/70 px-2 py-1.5 text-[11px] font-semibold text-ink ring-2 ring-brand">
                Guaca Wallet
                <Tap />
              </div>
              <Trigger />
              <Row icon={<Icon name="income" className="size-3.5" strokeWidth={2.2} />} label="Obtener contenido de URL" />
            </Phone>
          }
        >
          <p>
            Toca el nombre arriba («Nuevo atajo»), elige <strong className="text-ink">«Renombrar»</strong> y escribe, por ejemplo, <strong className="text-ink">Guaca Wallet</strong>.
          </p>
        </Step>

        <Step
          n={8}
          total={total}
          title="Un aviso al pagar (opcional)"
          phone={
            <Phone title="Guaca Wallet">
              <Row label="Mostrar notificación" value={<Variable>message</Variable>} hi />
              <div className="flex flex-col gap-1 rounded-lg bg-bg/70 p-2 text-[11px]">
                <span className="flex justify-between text-ink">
                  Tipo <span className="font-semibold text-brand">Diccionario</span>
                </span>
                <span className="flex justify-between text-ink">
                  Clave <code className="font-semibold">message</code>
                </span>
              </div>
              <div className="relative mt-2 flex gap-2 rounded-xl bg-bg/90 p-2 shadow">
                <span className="fab flex size-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold">G</span>
                <p className="min-w-0 text-[10px] leading-snug text-ink-2">Registrado: $ 85.000 en Éxito</p>
              </div>
            </Phone>
          }
        >
          <p>
            Agrega <strong className="text-ink">«Mostrar notificación»</strong>. En su texto queda el resultado de la URL: tócalo, cambia el{" "}
            <strong className="text-ink">Tipo</strong> a <strong className="text-ink">Diccionario</strong> y en la clave escribe <code>message</code>.
          </p>
          <p>Al pagar verás, por ejemplo, «Registrado: $ 85.000 en Éxito» o «Quedó por revisar en Movimientos».</p>
        </Step>

        <Step
          n={9}
          total={total}
          title="Paga y vincula la tarjeta"
          phone={
            <Phone title="Movimientos">
              <p className="text-[10px] font-semibold text-ink-3">POR REVISAR</p>
              <div className="relative flex flex-col gap-1 rounded-lg bg-bg/70 p-2 text-[11px] ring-2 ring-brand">
                <p className="text-ink">
                  <strong>Visa Oro</strong> · Éxito
                </p>
                <p className="num font-semibold text-ink">$ 85.000</p>
                <span className="self-start rounded-md bg-brand px-2 py-0.5 text-[10px] font-semibold text-on-brand">Registrar</span>
                <Tap />
              </div>
            </Phone>
          }
        >
          <p>
            Paga algo con Apple Pay. La <strong className="text-ink">primera vez</strong> con cada tarjeta, el pago llega a{" "}
            <strong className="text-ink">«Por revisar»</strong> en Movimientos: elige la cuenta, regístralo y la tarjeta queda vinculada.
          </p>
          <p>Desde ahí, los pagos con esa tarjeta entran solos. La verás arriba, en «Tarjetas vinculadas».</p>
        </Step>
      </Carousel>
      <p className="text-xs text-ink-3">
        Solo registra pagos con Apple Pay (iPhone o Apple Watch), no con la tarjeta física. Los pasos son de iOS 26. En iOS 17 y 18 se crea desde la pestaña{" "}
        <strong className="text-ink-2">Automatización</strong> con «Transacción» y hay que activar «Ejecutar inmediatamente»; lo demás es igual.
      </p>
    </div>
  );
}

/** One step of the quick setup: number, title and what to do. */
function Quick({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="fab flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">{n}</span>
      <div className="flex min-w-0 flex-col gap-1.5 pt-1 text-sm text-ink-2">
        <h4 className="font-semibold leading-tight text-ink">{title}</h4>
        {children}
      </div>
    </li>
  );
}

export function WalletGuide({ origin }: { origin: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="display text-xl">Cómo configurarlo</h3>
        <p className="text-xs text-ink-3">5 pasos · desde el iPhone</p>
      </div>
      {WALLET_VIDEO_URL && <WalletVideo src={WALLET_VIDEO_URL} />}
      <ol className="flex flex-col gap-4" aria-label="Configurar Apple Wallet">
        <Quick n={1} title="Genera y copia tu token">
          <p>
            Arriba en esta sección toca <strong className="text-ink">«Generar»</strong> y cópialo: ya viene listo para pegar, con la palabra <code>Bearer</code> incluida. Solo se muestra una vez; si lo pierdes, genera otro.
          </p>
        </Quick>
        <Quick n={2} title="Instala el atajo">
          <p>
            Ábrelo en el iPhone y toca <strong className="text-ink">«Agregar atajo»</strong>. Ya trae la dirección de Guaca, los datos del pago y el aviso.
          </p>
          <a className="btn-soft self-start" href={WALLET_SHORTCUT_URL} target="_blank" rel="noopener noreferrer" data-shortcut>
            Instalar atajo
          </a>
        </Quick>
        <Quick n={3} title="Pega tu token en el atajo">
          <p>
            En <strong className="text-ink">Atajos</strong> abre el atajo de Guaca. En <strong className="text-ink">Encabezados</strong>, toca el texto de{" "}
            <code>Authorization</code> y pega lo que copiaste, tal cual.
          </p>
        </Quick>
        <Quick n={4} title="Enciende la automatización">
          <p>
            En el atajo, toca la flechita de <strong className="text-ink">«Al tocar cualquier tarjeta»</strong> y activa <strong className="text-ink">«Automatización»</strong>.
            Mientras esté apagada, arriba dice que la automatización está desactivada y no se registra nada.
          </p>
          <p className="text-xs text-ink-3">
            Para probarlo, toca el botón de reproducir y acepta los permisos: te llega «Conexión lista». En inglés dice «When Any Card is tapped» y «Automation».
          </p>
        </Quick>
        <Quick n={5} title="Paga y vincula la tarjeta">
          <p>
            Desde ahí el atajo corre solo cada vez que pagas con Apple Pay. La <strong className="text-ink">primera vez</strong> con cada tarjeta, el pago
            llega a <strong className="text-ink">«Por revisar»</strong> en Movimientos: elige la cuenta, regístralo y la tarjeta queda vinculada.
          </p>
        </Quick>
      </ol>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-brand">¿Prefieres armarlo a mano? Ver los 9 pasos</summary>
        <div className="mt-3">
          <ManualSteps origin={origin} />
        </div>
      </details>
    </div>
  );
}
