import type { LuzConfig, ResolvedLuzConfig } from "./config";
import type { LuzRamp } from "./tools/hue";
/** Settings sub-object within tokens (metadata only). */
export interface TokenSettings {
  /** Resolved `config.selector`. */
  selector: string;
}

/** Baked OKLCH ramps keyed by palette name (as in `colors`). */
export type LuzPalettes = Record<string, LuzRamp>;

/** Full token set used by all downstream consumers. */
export interface LuzTokens {
  /** Metadata about the emitted theme block (selector). */
  settings: TokenSettings;
  /** Generated color variable map (primary/secondary/neutral shades, wheel, semantic aliases). */
  colors: Record<string, string>;
  /** Numeric OKLCH per palette/weight for every palette whose seed parsed, per scheme — both in `mode: "auto"`, only the active one otherwise. */
  palettes: Partial<Record<"light" | "dark", LuzPalettes>>;
  /** Generated size variable map (`--size-unit`, `--border-radius`, `--element-*`, `--space-N`, `--text-*`, …). */
  sizes: Record<string, string>;
  /** Non-color, non-size config fields (fonts, weights, line-height, …), echoed back as tokens. */
  typography: Partial<LuzConfig>;
}

/** Return value of the `luz()` function. */
export interface LuzResult {
  /** Effective config inputs, including derived colors, widths and preset values. */
  config: ResolvedLuzConfig;
  /** Raw tokens object (structured). */
  tokens: LuzTokens;
  /** CSS custom property declarations as a single string, active scheme only — in `mode: "auto"` the scheme-dependent scalars carry their light value. */
  variables: string;
  /** CSS @property generated via tokens */
  properties: string;
  /** `properties` + the `selector { … }` block, plus the `prefers-color-scheme: dark` override of the scheme-dependent scalars in `mode: "auto"`. */
  theme: string;
}
