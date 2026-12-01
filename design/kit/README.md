# Kit de diseño de Guaca · Barro y uchuva

Las reglas del manual de marca convertidas en código. Sirve para la web (Next.js + Tailwind 4), la app (Expo), los correos y las piezas.

Hoy la app usa todavía el tema violeta en `src/app/globals.css`. El kit vive aparte, con el prefijo `--g-` y clases `g-`, para migrar pantalla por pantalla sin romper nada.

## Archivos

| Archivo | Qué trae |
| --- | --- |
| `tokens.css` | Colores de día y de noche, espaciado de 8 px, esquinas, letra, sombras y curvas, como variables `--g-*`. La noche sigue al sistema o a `data-theme="dark"` en `<html>` o en cualquier elemento |
| `components.css` | Página y grilla (4/8/12 columnas), tarjetas, botones, chips, estados, caja de ícono, píldora de vista, barra de pestañas con burbuja y «+», confirmación breve, banners y hoja |
| `motion.css` | Las animaciones del manual como clases de un solo uso (`g-anim-*`) y su apagado con `prefers-reduced-motion` |
| `tokens.ts` | Los mismos valores como datos, para la app de Expo, gráficas y correos |
| `icons.ts` | Los trazos de los íconos de línea (`ICONS.cart`, `ICONS.bills`…). Sin emojis |
| `logo.tsx` | `GuacaMark`, `GuacaLogo` y `GuacaAppIcon` en React |
| `assets/` | Símbolo e ícono de la app en SVG y PNG (512 y 1024 px) |
| `preview.html` | Página de muestra con los dos temas lado a lado. Ábrela en el navegador |

## Uso en la web

```css
/* src/app/globals.css, después de @import "tailwindcss"; */
@import "../../design/kit/tokens.css";
@import "../../design/kit/components.css";
@import "../../design/kit/motion.css";

@theme inline {
  --color-g-page: var(--g-page);
  --color-g-card: var(--g-card);
  --color-g-ink: var(--g-ink);
  --color-g-ink-2: var(--g-ink-2);
  --color-g-ink-3: var(--g-ink-3);
  --color-g-action: var(--g-action-solid);
  --color-g-mint: var(--g-mint);
  --color-g-pitaya: var(--g-pitaya);
  --color-g-maiz: var(--g-maiz);
}
```

Con eso funcionan tanto las clases del kit (`g-card`, `g-btn`) como las de Tailwind (`bg-g-card`, `text-g-ink-2`).

```tsx
import { ICONS } from "@/../design/kit/icons";
import { GuacaLogo } from "@/../design/kit/logo";

<button className="g-btn">Guardar gasto</button>
<span className="g-icon-box"><svg viewBox="0 0 24 24" className="g-icon" aria-hidden="true"><path d={ICONS.cart} /></svg></span>
<div className="g-segmented" style={{ "--n": 3, "--i": 1 } as React.CSSProperties}>…</div>
<span className="g-bubble" style={{ "--at": 3 } as React.CSSProperties} />  {/* 0, 1, 3, 4: la columna de la pestaña */}
```

## Migración desde el tema actual

| Hoy (`globals.css`) | Kit |
| --- | --- |
| `--bg`, `--aurora` | `--g-page`, `--g-page-lights` (de noche, sin luces) |
| `--surface`, `.card` | `--g-card`, `.g-card` |
| `--brand` (violeta), `.btn`, `.fab` | `--g-action` (uchuva), `.g-btn`, `.g-plus` |
| `--savings` | `--g-mint` |
| `--debt` | `--g-pitaya` |
| `--warn` | `--g-maiz` |
| `.segmented`, `.segmented-thumb` | `.g-segmented`, `.g-segmented-thumb` |
| `.liquid-bar`, `.liquid-bubble`, `.tab-notch` | `.g-tabbar`, `.g-bubble` (la muesca ya viene incluida) |
| Web: 6 columnas, espacio de 20 px | `.g-grid`: 12 columnas, espacio de 24 px |

Orden sugerido: tokens → tarjetas y botones → barra y píldora → íconos (quitar emojis) → animaciones. Cada paso se prueba en día, en noche, con «Ocultar saldos» y con movimiento reducido.

## Notas

- **Ícono de la app:** es «guaca» en Outfit 800, café (#2A1710) sobre crema (#F7F1EA), con la moneda de oro (#F2B33D) cayendo sobre la «g». Plano, sin degradados ni brillo. La vasija sigue siendo el logo dentro de la app. El PNG de 1024 px es un cuadrado sin transparencia, listo para tiendas, porque el teléfono pone las esquinas.
- **Ícono del navegador (favicon):** es la vasija sola, sin fondo (`src/app/icon.svg`, el mismo dibujo de `guaca-simbolo.svg` recortado más justo). A 16 px la palabra «guaca» no se lee; la vasija sí.
- **Al cambiar el ícono**, sube `ICON_VERSION` en `src/lib/brand.ts` para que Android lo note. En iPhone no se actualiza solo: hay que quitar la app del escritorio y volver a agregarla.
- **Videos y novedades:** las reglas de los videos tutoriales, del aviso de novedad y del atajo de Apple Wallet están en el tablero «Videos y novedades» del manual v1.2 (lienzo y PDF).
- **Letras:** Outfit y Plus Jakarta Sans. La app ya las carga con `@fontsource-variable`; `tokens.css` nombra las dos versiones.
- **Si cambia un valor:** hay que cambiarlo en `tokens.css` (en los dos bloques de noche) y en `tokens.ts`.
