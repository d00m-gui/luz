---
title: "Layout"
fields:
  - "transition"
  - "shadow"
  - "elevation"
  - "depthSign"
  - "spacing"
  - "background"
  - "foreground"
order: 4
examples:
  - label: "Overrides de layout base"
    lang: "ts"
    code: |
      luz({
        primary: "#f28c20",
        transition: "all ease 150ms",
        shadow: "md",
        spacing: "1.5rem",
      })
---

`background`/`foreground` sobreescriben los shades de `neutral` que
`luz` usa por defecto (900/100 o 100/900 según `mode`) — útil para fijar
un fondo que no siga la escala de grises generada. `spacing` reemplaza
el gutter derivado de `base` sin afectar el resto de la escala de
tamaños.

`shadow` elige `"none"`, `"sm"`, `"md"` o `"lg"` (default `"none"`).
La escala pública `SHADOW_SCALE` y los tokens `--shadow-*` son la misma
fuente; cards, popovers y diálogos leen `--box-shadow`, que apunta al
nivel elegido. Sombras y separación de luminosidad (`elevation`) son
independientes: una superficie elevada puede no proyectar sombra.
Una sombra libre se fija por `vars: { "box-shadow": "..." }`.
