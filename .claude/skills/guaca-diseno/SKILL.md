---
name: guaca-diseno
description: Diseñar o construir cualquier cosa visual o de texto de Guaca siguiendo su manual de marca (Barro y uchuva) y el kit de design/kit. Usar al crear o cambiar pantallas, componentes, estilos, íconos, animaciones, textos de la app, avisos y notificaciones, correos, piezas para redes o papelería, o al revisar si algo respeta la marca.
---

# Diseño de Guaca

Guaca es una app de finanzas personales para Colombia. Su marca es **Barro y uchuva**:

- **Barro y oro:** la marca.
- **Uchuva:** la acción.
- **Menta y pitaya:** si la plata va bien o mal.

Personaje: **el Cuidador** con algo de **el Sabio**. Avisa a tiempo, explica claro, no regaña y no promete riquezas.

El código de la marca está en `design/kit/` (léelo antes de escribir estilos):

- `tokens.css`
- `components.css`
- `motion.css`
- `icons.ts`
- `logo.tsx`
- `tokens.ts`

Para ver cómo se ven, abre `design/kit/preview.html`.

## No negociables

1. El logo no se toca: ni estirado, ni recoloreado, ni con efectos. Usa `GuacaMark`, `GuacaLogo`, `GuacaAppIcon` o `design/kit/assets/`.
2. **Nada de emojis**, ni en la interfaz, ni en los textos, ni en el logo. Solo íconos de línea de `icons.ts`. Si falta uno, dibújalo igual: retícula de 24, trazo de 1,8, puntas redondas, sin relleno, `currentColor`.
3. Un solo botón uchuva lleno (`g-btn`) por pantalla. Los demás son `g-btn-soft` o `g-btn-ghost`. Borrar usa `g-btn-danger` (pitaya).
4. El color nunca habla solo: menta, pitaya y maíz van siempre con texto o ícono.
5. Contraste de 4,5:1 en texto (3:1 en cifras grandes, íconos y bordes de campos), en día y en noche. Los textos de color usan las variantes `*-ink`.
6. Zonas táctiles de 44 px como mínimo y 8 px entre una y otra.
7. Cifras con números tabulares (`g-num`) y formato colombiano: `$ 1.200.000`, `US$ 80`, `−$ 182.000`. Pon un espacio que no se corte entre el signo y la cifra.
8. Nunca datos reales en maquetas, capturas, pruebas ni ejemplos. Usa nombres inventados (Ana, Beto, Caro) y bancos que no existen. El repositorio es público.
9. Toda cifra respeta «Ocultar saldos» y toda animación se apaga con `prefers-reduced-motion`.
10. Sin culpa, sin miedo y sin promesas de ganancia.

## Sistema visual

- **Temas:**
  - Día: crema `#fbf5ef` con luces suaves y tarjetas de vidrio claro.
  - Noche: casi negro `#0c0a09` y plano. El degradado va solo en las tarjetas de balance y de cuentas, y los botones son sólidos.
  - Siempre a través de `--g-*`, nunca con colores sueltos.
- **Grilla:** celular de 4 columnas con margen de 16; tablet de 8 con margen de 24; web de 12 con medianil de 24 y contenido de 1024 px como máximo (`g-container`, `g-grid`). En celular se dejan 120 px libres abajo para la barra.
- **Espacio:** pasos de 8 px (`--g-space-*`). El 4 y el 12 solo sirven para ajustes finos.
- **Esquinas:**
  - 8: etiquetas
  - 16: botones y campos
  - 24: tarjetas
  - 28: barra y hojas
  - píldora: chips, estados y vistas
- **Sombras:**
  - 0: plano
  - 1: tarjeta
  - 2: balance y cuentas
  - 3: barra, «+», hojas y menús

  De día son cálidas (barro). De noche casi no hay: profundidad con borde y un paso de color.
- **Letra:**
  - Outfit 700/800: títulos y cifras (cifra principal 46, título de pantalla 30, de sección 20).
  - Plus Jakarta Sans: texto (cuerpo 15, detalle 13, botón 15 en 700, pestaña 11 en 600).
- **Barra del celular:** vidrio en los dos temas y burbuja detrás de la pestaña abierta (`g-bubble` con `--at`). El «+» mide 68 px y va en la muesca. Las pestañas son Inicio, Movim., Pagos y Créditos y metas.
- **Vistas de una pantalla:** la píldora `g-segmented` (de 2 a 4 opciones), nunca pestañas sueltas.
- **Campos:**
  - En el kit, `g-input`, y un selector envuelto en `g-select` con el ícono `chevronDown`. En la app, la clase `input`.
  - Letra de 16 px como mínimo, porque si es menor el iPhone hace zoom al tocar el campo.
  - Todos los campos de una hoja tienen la misma altura: `min-height: calc(1.5em + 1.25rem + 2px)`.
  - El borde es `--field-line` (`--g-field-line` en el kit): de día `#9a8273`, 3,5:1 contra el campo, para que se vea la caja sin depender de la etiqueta; de noche la línea fina de siempre. Nunca `--line` en un campo de día: casi no se ve (1,3:1).
  - Fecha y selectores no usan el estilo de Safari, que ignora el relleno y la altura y corta el texto. Llevan `appearance: none`.
  - En el computador, los selectores son `SelectField` (la lista propia de Guaca). En pantallas táctiles, `SelectField` usa `.native-select`: el campo con nuestro estilo y la flecha `Chevron`, y al tocarlo abre la ruleta del sistema.
  - Un texto largo termina en «…», nunca cortado a la mitad.
  - Nunca un `<select>` suelto.

## Movimiento

Clases en `motion.css`, valores en `--g-ease-*` y `--g-dur-*`.

- **Micro** (120 ms) y **base** (220 ms): curva 0.2 0.8 0.2 1.
- **Énfasis** (420–460 ms): rebote 0.3 1.35 0.5 1.
- **Celebración** (1200 ms) y **salida** (180 ms).

Las ocho animaciones de la marca:

1. La moneda cae en la guaca al guardar.
2. La burbuja de la barra.
3. La píldora que se estira.
4. Las cifras que ruedan.
5. El anillo que se llena.
6. La confirmación breve: 4 s y con «Deshacer».
7. Meta cumplida: solo en logros reales.
8. La hoja que sube.

Solo se animan posición, tamaño y transparencia. Ninguna animación bloquea, y hay una sola de énfasis a la vez. En iPhone no se usan transiciones de vista entre pantallas.

## Voz

- **Persona:** de tú, siempre. Español de Colombia: arriendo, celular, extracto, consignar.
- **Frases:** menos de 20 palabras y con verbo activo. La cifra va al principio o al final.
- **Títulos:** solo la primera letra en mayúscula y sin punto.
- **Botones:** verbo en infinitivo («Guardar gasto», «Marcar pagado»), nunca «OK».
- **Signos:** siempre ¿ y ¡ de apertura. Máximo una admiración por pantalla y nada en MAYÚSCULAS.
- **Palabras:** «lo que tienes / lo que debes», no activos/pasivos; «movimiento», no transacción; «tope», no límite presupuestal; «persona», no usuario; «No pudimos guardar», no «Error en la operación».
- **Tono según el momento:**
  - Bienvenida: cálida y breve.
  - Logro: alegre sin exagerar.
  - Aviso: directo.
  - Exceso: sin culpa y con salida («Mercado va $ 200.000 sobre el tope. ¿Lo subes este mes?»).
  - Error: honesto y útil.
  - Pantalla vacía: invita a empezar.

## Avisos, correos y redes

- **Avisos:**

  | Tipo | Cuándo | Cuánto dura |
  | --- | --- | --- |
  | Push | Algo afuera pide hacer algo | Hasta que se toque |
  | Campana | Todo lo que hay que ver | Hasta leerlo |
  | Banner `g-banner` | Algo de esta pantalla | Hasta resolverlo |
  | Toast `g-toast` | Justo después de guardar, mover o borrar | 4 s |
  | Pregunta | Antes de algo que no se deshace | Hasta responder |
  | Novedad (hoja) | Algo nuevo que le sirve a esa persona (ej. `WalletPromo`) | Una sola vez; nunca encima de otra hoja |

  Máximo un push al día que no sea un vencimiento, entre las 8:00 y las 20:00. Título de hasta 40 caracteres y texto de hasta 90. Sin montos en la pantalla bloqueada salvo que la persona lo active.
- **Correos:**
  - Fondo crema `#f4ebe3` con tarjeta blanca y 600 px de ancho máximo.
  - Encabezado barro oscuro con el logo, título con la cifra, máximo 3 párrafos y un botón uchuva.
  - El pie dice por qué llegó el correo.
  - Asunto de 45 caracteres o menos y remitente «Guaca».
- **Redes:**
  - Una idea por pieza (máximo 20 palabras), la cifra grande y el logo pequeño abajo a la izquierda.
  - Márgenes de 80 px en 1080. Fondos noche, crema o barro.
  - En historias no va nada en los 250 px de arriba ni en los 340 de abajo.
  - Cifras inventadas y marcadas como ejemplo.
- **Videos tutoriales:**
  - Vertical 1080 × 1920: encabezado con el logo y «Paso n de N», el celular al centro, etiqueta uchuva sobre lo que se toca (con el nombre en inglés debajo) y subtítulos en caja café con la palabra que suena en oro.
  - Voz Paloma a +2 % y +4 % de tono; lo que pronuncia mal se escribe como suena solo en su guion (Authorization → «Ozorizéishon»). Sin «¡Listo!» suelto.
  - Tokens tapados con «Bearer ••••••», no solo desenfocados. Cada versión nueva del video en la app va con otro nombre de archivo.
- **Ícono:** en el escritorio, «guaca» café sobre crema con la moneda de oro (`GuacaAppIcon`); en la pestaña del navegador, la vasija sola.

## Cómo trabajar

1. Antes de diseñar, busca si ya existe un componente `g-*` o un patrón en la app. Reutiliza antes de inventar.
2. Escribe estilos con tokens `--g-*` y clases `g-*`, o con clases de Tailwind mapeadas a ellos. Nada de colores o medidas sueltas que no estén en el kit.
3. Si hace falta algo nuevo (token, componente, ícono, animación), agrégalo al kit y dilo en tu respuesta, para que el manual se actualice.
4. Antes de dar por terminado:
   - Mira el resultado renderizado en 390 px y en 1280 px, de día y de noche.
   - Revisa el contraste, las zonas táctiles, que no haya emojis, que las cifras no se partan y que los datos sean inventados.
   - Prueba cada formulario con el toque activado, como en el celular. En pantallas táctiles la app cambia a los controles nativos, y ahí es donde se cortan los textos de campos y selectores.
   - Comprueba que con movimiento reducido no se mueva nada.
5. Las capturas con datos reales nunca van al repositorio.
