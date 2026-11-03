import type { LuzConfig, SchemeName } from "./config";
import { SHADOW_SCALE } from "./config-resolution";
import { formatOklch, type OklchSeed } from "./tools/gamut";
import { luzOnColor, luzPaletteSeeds, luzShades, nearestSchemeWeight, type LuzPalette, type LuzRamp } from "./tools/hue";
import type { LuzPalettes } from "./tokens";
/** Builds colors and non-color scalars for one light/dark scheme. */
export function buildScheme(
  reverse: boolean,
  settings: LuzConfig,
  namedPalettes: readonly LuzPalette[],
  accentPalettes: readonly LuzPalette[],
  wheelPalettes: readonly LuzPalette[],
  warningSeed: OklchSeed | null,
): {
    palettes: LuzPalettes;
    colors: Record<string, string>;
    scalars: Record<string, string>;
  } {
    const { schemeLightness, background, foreground, accent, elevation, depthSign, borderOpacity, shadow, density, tactility } = settings;
    const normalSchemeChroma = settings.schemeChroma ?? 1;
    const palettes: LuzPalettes = {};
    for (const palette of [...namedPalettes, ...wheelPalettes]) {
      if (palette.seed) {
        palettes[palette.name] = luzPaletteSeeds(palette.seed, reverse);
      }
    }
    const warningRamp = warningSeed
      ? luzPaletteSeeds(warningSeed, reverse)
      : undefined;

    /** One shade with chroma scaled by `factor`: literal from `ramp` when baked, else a live `calc()` against `liveVarRef`. */
    function shade(
      ramp: LuzRamp | undefined,
      weight: number,
      factor: number,
      liveVarRef: string,
    ): string {
      const baked = ramp?.[weight];
      if (!baked) return factor === 1 ? liveVarRef : `oklch(from ${liveVarRef} l calc(c * ${factor}) h)`;
      return formatOklch(baked.l, baked.c * factor, baked.h);
    }

    /** Scheme shade nearest to the requested lightness, or its seed-shade default. */
    function scheme(
      slot: SchemeName,
      ramp: LuzRamp | undefined,
      liveVarRef: (weight: number) => string,
    ): string {
      const target = typeof schemeLightness === "number" ? schemeLightness : schemeLightness?.[slot];
      if (target !== undefined && !ramp) {
        return `oklch(from ${liveVarRef(500)} ${target} calc(c * ${normalSchemeChroma}) h)`;
      }
      const weight = target !== undefined && ramp
        ? nearestSchemeWeight(ramp, target)
        : slot === "neutral" ? 800 : 500;
      return shade(ramp, weight, normalSchemeChroma, liveVarRef(weight));
    }

    const colors: Record<string, string> = {};
    for (const { name, color } of namedPalettes) {
      colors[name] = color;
      Object.assign(
        colors,
        luzShades(name, `var(--${name})`, reverse, palettes[name]),
      );
    }
    colors.background = background ?? "var(--neutral-900)";
    colors.foreground = foreground ?? "var(--neutral-100)";
    for (const { name } of accentPalettes) {
      colors[`on-${name}`] = luzOnColor(`var(--${name})`);
    }
    for (const { name, color } of wheelPalettes) {
      const seedVar = `var(--${name}-seed)`;
      colors[`${name}-seed`] = color;
      Object.assign(colors, luzShades(name, seedVar, reverse, palettes[name]));
      colors[name] = `var(--${name}-500)`;
      colors[`on-${name}`] = luzOnColor(seedVar);
    }

    const p = palettes;
    Object.assign(colors, {
      "scheme-primary": scheme(
        "primary",
        p.primary,
        (w) => `var(--primary-${w})`,
      ),
      "scheme-secondary": scheme(
        "secondary",
        p.secondary,
        (w) => `var(--secondary-${w})`,
      ),
      "scheme-tertiary": scheme(
        "tertiary",
        p.tertiary,
        (w) => `var(--tertiary-${w})`,
      ),
      "scheme-quaternary": scheme(
        "quaternary",
        p.quaternary,
        (w) => `var(--quaternary-${w})`,
      ),
      "scheme-neutral": scheme(
        "neutral",
        p.neutral,
        (w) => `var(--neutral-${w})`,
      ),
      "scheme-info": scheme("info", p.blue, () => "var(--info)"),
      "scheme-danger": scheme("danger", p.red, () => "var(--danger)"),
      "scheme-success": scheme("success", p.green, () => "var(--success)"),
      "scheme-warning": scheme("warning", warningRamp, () => "var(--warning)"),
      anchor: shade(p.blue, 200, 0.6, "var(--info)"),
      "anchor-secondary": shade(p.secondary, 500, 0.6, "var(--secondary-500)"),
      "anchor-tertiary": shade(p.tertiary, 500, 0.6, "var(--tertiary-500)"),
      "anchor-quaternary": shade(
        p.quaternary,
        500,
        0.6,
        "var(--quaternary-500)",
      ),
      "anchor-danger": shade(p.red, 200, 0.6, "var(--danger)"),
      "anchor-success": shade(p.green, 200, 0.6, "var(--success)"),
      "anchor-warning": shade(warningRamp, 200, 0.6, "var(--warning)"),
      "scheme-accent": `var(--scheme-${accent})`,
    });

    /** Unitless/length knobs, kept out of the `light-dark()` color merge. */
    const scalars: Record<string, string> = {
      "depth-base": "0",
      "depth-max": `${0.125 * elevation!}`,
      "depth-decay": "0.6",
      "depth-sign": `${depthSign ?? (reverse ? -0.3 : 0.3)}`,
      "border-opacity": `${borderOpacity}`,
      "box-shadow": `var(--shadow-${shadow})`,
      ...Object.fromEntries(Object.entries(SHADOW_SCALE).map(([name, value]) => [`shadow-${name}`, value])),
      density: `${density}`,
      "state-hover-delta": `${0.08 * tactility!}`,
      "state-pressed-delta": `${0.06 * tactility!}`,
      "state-pressed-shift": `${0.1 * tactility!}ch`,
      "duration-fast": "120ms",
      "duration-base": "200ms",
      "duration-slow": "320ms",
      "ease-out": "cubic-bezier(0.23, 1, 0.32, 1)",
      "ease-spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
    };

    Object.assign(colors, {
      "element-background": "var(--background)",
      "element-border-color": "oklch(from var(--foreground) l c h / 20%)",
      "border-color": "oklch(from var(--foreground) l c h / 50%)",
      "on-element": "var(--primary-100)",
      "on-element-active": "var(--primary-50)",
      "on-element-placeholder": "oklch(from var(--foreground) l c h / 50%)",
    });
    return { palettes, colors, scalars };
  }
