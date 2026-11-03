---
title: "Color"
fields:
  - "primary"
  - "secondary"
  - "neutral"
  - "accent"
  - "borderOpacity"
  - "mode"
  - "schemeLightness"
  - "schemeChroma"
  - "borderWidth"
order: 2
examples:
  - label: "Paleta con secundario explícito"
    lang: "ts"
    code: |
      luz({
        primary: "#f28c20",
        secondary: "#2563eb",
        mode: "auto",
      })
  - label: "Neutro propio y acento secundario"
    lang: "ts"
    code: |
      luz({
        primary: "#7c5cff",
        secondary: "#ffb38a",
        neutral: "#0e1020",
        accent: "secondary",
        borderOpacity: 0.4,
      })
  - label: "Acento distinto en una sección"
    lang: "css"
    code: |
      .inspector {
        --scheme-accent: var(--scheme-primary);
      }
  - label: "Marca sobre una superficie, sin declarar texto"
    lang: "css"
    code: |
      .card.brand {
        --current-bg: oklch(0.42 0.11 264);
      }
      .card.brand .badge {
        --current-bg: oklch(0.62 0.14 264);
      }
  - label: "Motor OKLCH sin luz()"
    lang: "ts"
    code: |
      import { contrastRatio, oklchToSrgb, srgbToOklch } from "@d00m-gui/luz/color";

      const brand = srgbToOklch([0, 125, 234]);
      // { l: 0.5937882089772928, c: 0.1883495436898707, h: -106.11389388258317 }
      oklchToSrgb({ ...brand, l: 0.85 }); // [172, 209, 255]
      contrastRatio(brand, srgbToOklch([255, 255, 255])); // 4.1003220927636
---

Sin `secondary`, se deriva rotando el hue de `primary` 180° — no hace
falta definirlo si alcanza con un complementario automático. La paleta
primaria es siempre `--primary-*` y la de grises `--neutral-*`.
`mode: "auto"` emite paleta clara en `:root` y oscura bajo
`prefers-color-scheme: dark`, a diferencia de `"light"`/`"dark"` que
fijan una sola.

`neutral` es la semilla de la rampa `--neutral-*` (tarjetas, bordes,
`scheme-neutral`, y el `background`/`foreground` por defecto). Sin
`neutral`, la rampa sale de `primary` con `neutralTint`; con `neutral`,
`neutralTint` no se aplica. `background`/`foreground` siguen siendo
overrides aparte que no tocan la rampa.

`accent` (`"primary"` o `"secondary"`, default `"primary"`) elige qué
esquema marca los estados: foco, texto seleccionado, tab activo, link
actual de `nav`, swatch seleccionado, pasos del wizard y el badge sin
clase. Sale como `--scheme-accent`, vivo: redeclararlo en un contenedor cambia
el acento solo ahí. Una clase de esquema explícita (`.danger`,
`.primary`, …) sigue ganando sobre el acento.

`borderOpacity` (default `0.3`) multiplica el alfa de los contornos de
todos los componentes: neutros, esquema, validación y estados activos,
incluidos `.alert`, `.soft`, `.outline`, badges, cards, campos y tablas.
Sale como `--border-opacity`, pisable por subárbol: `0` oculta los
contornos sin cambiar su ancho y `1` conserva el alfa original del color.
Los anillos de foco y los trazos de íconos (check, chevron) son independientes.

`--current-bg` y `--current-color` son API pública: el primero es "el
fondo de esto", el segundo el texto legible sobre ese fondo.
`_contrast.css` lo calcula para cualquier elemento
(`* { --current-color: var(--on-scheme, color(from var(--current-bg) xyz-d65 …)) }`),
así que reescribir `--current-bg` en un scope alcanza para vestir una
superficie de marca — el texto se recalcula solo y no hay que declarar
ningún color: ninguna de las dos reglas del ejemplo declara `color`.

El texto automático elige blanco o negro según cuál tiene mayor ratio
WCAG, usando la luminancia relativa XYZ (`y`), no la claridad OKLCH.
`--on-scheme` permite un texto fijo (`button.danger { --on-scheme: white }`).
La elección asume un fondo opaco: un fondo translúcido necesita un
`--on-scheme` explícito si el backdrop cambia su contraste.

`schemeLightness` acepta un objetivo OKLCH 0–1 global o por esquema
(`{ warning: 0.8, primary: 0.6 }`); cada rampa elige el shade más cercano.
Sin objetivo se conserva el shade de la semilla (`neutral`: 800, resto: 500).
Con una semilla CSS viva el objetivo se aplica mediante color relativo.
`borderWidth` es un largo CSS; sin él deriva de `base / 128`, redondeado
a `0.1rem` (`0.1rem` con `base: 16`). `vars["border-width"]` sigue ganando.

`--scheme` es la palanca del otro extremo. Las clases de esquema
(`.primary`, `.danger`, `.neutral`, …) solo fijan `--scheme`, y cada
componente lo convierte en su propio `--current-bg`: sólido en
`.card`/`button`/`.stat`, 26% de opacidad en `.badge`, 12% mezclado con
`--background` en `.alert`. Como es una custom property, fijarla en un
contenedor tiñe todo lo que haya adentro sin saber qué componentes son.

`--element-background` es el fondo de superficie que `_depth.css`
calcula por nivel de anidamiento (`:root` = `--background`; cada
componente elevado se aclara u oscurece según `elevation` y `depthSign`).
`elevation` (0–4, default `1`) multiplica la separación de la curva;
`0` es plano. La dirección automática conserva `0.3` en claro y `-0.3`
en oscuro; `depthSign` permite elegirla aparte. Es el token para pintar
un adorno propio "del mismo color que la superficie que lo contiene",
y el fallback de `--current-bg` en
`.card`/`.stat` cuando no hay `--scheme`.

`@d00m-gui/luz/color` expone el mismo motor OKLCH con el que `luz()`
bakea los shades, sin llamar a `luz()`: `srgbToOklch([r, g, b])` (0–255)
devuelve `{ l, c, h }`, `oklchToSrgb({ l, c, h })` devuelve una tupla
0–255 ya mapeada al gamut sRGB y `contrastRatio(a, b)` el ratio WCAG 2.1
(21 entre blanco y negro), además de
`parseColorToOklch`/`formatOklch`/`clampToSrgb`/`maxSrgbChroma`/
`isInSrgbGamut`. Un preview en cliente calcula los mismos números que el
CSS emitido en vez de duplicar la conversión.
