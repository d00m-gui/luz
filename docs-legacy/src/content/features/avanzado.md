---
title: "Avanzado"
fields:
  - "properties"
  - "vars"
  - "tactility"
order: 5
examples:
  - label: "@property y overrides crudos"
    lang: "ts"
    code: |
      luz({
        primary: "#f28c20",
        properties: true,
        vars: {
          "space-4": "1.1rem",
          "brand-outline": "0.125rem",
        },
      })
  - label: "Marca táctil vs. marca plana"
    lang: "ts"
    code: |
      // táctil
      luz({
        primary: "#f28c20",
        tactility: 2,
      })

      // plana
      luz({
        primary: "#f28c20",
        tactility: 0,
      })
---

`vars` se mergea al final del pipeline: pisa cualquier token generado
por nombre (como `space-4` arriba) o agrega uno nuevo si el nombre no
existe todavía. `properties` solo agrega las declaraciones `@property`
por token — no cambia ningún valor, habilita animación/transición de
custom properties donde el navegador lo soporte.

Sin `@property` un custom property es opaco para el navegador — un
`transition` sobre un ángulo o un stop de gradiente salta en vez de
animar, porque no hay `syntax` declarado para interpolar. Con
`@property --angle { syntax: "<angle>"; }` (o `<percentage>`, etc.)
el navegador sabe interpolar y el `transition` anima de verdad — así
es como funcionan los tres gradientes animados de
[Animated gradients (`@property`)](/components/gradient-property),
mezclando `--primary`/`--secondary`/`--neutral` en hover.

`tactility` (número 0–4, default `1`) controla juntos el tinte de hover,
el tinte adicional presionado y el desplazamiento: `0.08 × tactility`,
`0.06 × tactility` y `0.1ch × tactility`. `0` aplana los tres y `2`
duplica la respuesta. Los tokens `--state-hover-delta`,
`--state-pressed-delta` y `--state-pressed-shift` siguen vivos y se pueden
redefinir por subárbol o mediante `vars`.

`luz(config).config` expone los valores efectivos de todos los campos,
incluidos colores derivados, `borderWidth`, `spacing` y `sizeFluidRange`
resuelto desde `preset`. Los valores dependientes del modo o de colores
CSS vivos quedan como expresiones CSS; `depthSign` usa `"auto"` cuando
cambia con el esquema. `vars` permanece separado y gana sobre los tokens finales.

Todo el CSS que entrega luz (reset, componentes, tema, bridge y
utilities) vive en la capa `@layer luz`. Cualquier regla del proyecto que
no esté en una capa le gana, sin importar el orden de los `@import` ni la
especificidad: un `.mi-handle { position: absolute }` pisa a
`.pane-handle` aunque tengan el mismo peso. Importarlo con `layer(app)`
lo anida como `app.luz`. Como en cualquier capa, los `!important` de luz
(`prefers-reduced-motion`, impresión) le ganan a los `!important` sin
capa.
