import type { LuzConfig } from "./config";
import type { LuzResult, LuzTokens } from "./tokens";
import { effectiveConfig, resolveConfig } from "./config-resolution";
import { buildScheme } from "./scheme";
import { themeVariables } from "./theme-variables";
import { parseColorToOklch, type OklchSeed } from "./tools/gamut";
import {
  luzHarmonyColorSeeds,
  luzHarmonyColors,
  type ColorHarmony,
  type LuzPalette,
} from "./tools/hue";
import { luzProperty } from "./tools/props";
import {
  luzSizes,
  luzSpace,
  luzTextScale,
  luzTypeLandmarks,
} from "./tools/sizes";
import {
  luzWheelPalettes,
  WHEEL_CHROMA,
  WHEEL_HUE_NAMES,
  type WheelHueName,
} from "./tools/wheel";

/** Merges a light and a dark color map into one, wrapping each differing entry in `light-dark()`. */
function mergeLightDark(
  light: Record<string, string>,
  dark: Record<string, string>,
): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const [key, lightValue] of Object.entries(light)) {
    const darkValue = dark[key];
    merged[key] =
      darkValue !== undefined && darkValue !== lightValue
        ? `light-dark(${lightValue}, ${darkValue})`
        : lightValue;
  }
  return merged;
}

/** Generates resolved config, theme tokens and CSS custom properties. */
export function luz(config?: LuzConfig): LuzResult {
  const settings = resolveConfig(config);

  const wheelOverrides: Partial<Record<WheelHueName, string>> = {};
  for (const hueName of WHEEL_HUE_NAMES) {
    const value = settings[hueName];
    if (value !== undefined) wheelOverrides[hueName] = value;
  }

  const {
    primary,
    neutral,
    accent: _accent,
    mode,
    base,
    selector,
    neutralTint,
    surfaceTint,
    schemeLightness: _schemeLightness,
    schemeChroma: _schemeChroma,
    borderOpacity: _borderOpacity,
    borderWidth,
    power,
    secondary,
    tertiary,
    quaternary,
    harmony,
    background: _background,
    foreground: _foreground,
    properties: generateProperties,
    preset: _preset,
    sizeRelativeToBase,
    sizeFluidRange,
    spaceSteps,
    radius,
    radiusSteps,
    tactility: _tactility,
    spacing,
    density: _density,
    elevation: _elevation,
    depthSign: _depthSign,
    shadow: _shadow,
    exclude: _exclude,
    vars,
    ...typography
  } = settings;
  for (const hueName of WHEEL_HUE_NAMES) delete typography[hueName];

  const normalPrimary = primary as string;
  const normalBase = base as number;
  const normalNeutralTint = neutralTint as number;
  const normalSurfaceTint = surfaceTint as number;
  const isAuto = mode === "auto";
  const isDark: boolean = isAuto ? false : mode === "dark";

  const primaryCSSVar = "var(--primary)";
  const primarySeed = parseColorToOklch(normalPrimary);
  const harmonyColors = luzHarmonyColors(
    primaryCSSVar,
    harmony as ColorHarmony,
  );
  const harmonySeeds = primarySeed
    ? luzHarmonyColorSeeds(primarySeed, harmony as ColorHarmony)
    : [];

  const primaryPalette: LuzPalette = {
    name: "primary",
    color: normalPrimary,
    seed: primarySeed,
  };
  const neutralPalette: LuzPalette = {
    name: "neutral",
    color:
      neutral ??
      `oklch(from ${primaryCSSVar} l calc(c * ${normalNeutralTint}) h)`,
    seed:
      neutral !== undefined
        ? parseColorToOklch(neutral)
        : primarySeed
          ? { ...primarySeed, c: primarySeed.c * normalNeutralTint }
          : null,
  };

  /** OKLCH lightness of quaternary's "ink" fallback (harmonies without a 4th hue). */
  const QUATERNARY_INK_LIGHTNESS = 0.25;

  /** The explicit config color, else the harmony's color for `slot`, else `fallback`. */
  function accentPalette(
    name: string,
    explicit: string | undefined,
    slot: number,
    fallback: Omit<LuzPalette, "name">,
  ): LuzPalette {
    if (explicit !== undefined) {
      return { name, color: explicit, seed: parseColorToOklch(explicit) };
    }
    const color = harmonyColors[slot];
    if (color === undefined) return { name, ...fallback };
    return { name, color, seed: harmonySeeds[slot] ?? null };
  }

  const neutralFallback = {
    color: "var(--neutral)",
    seed: neutralPalette.seed,
  };
  const secondaryPalette = accentPalette(
    "secondary",
    secondary,
    0,
    neutralFallback,
  );
  const tertiaryPalette = accentPalette(
    "tertiary",
    tertiary,
    1,
    neutralFallback,
  );
  const quaternaryPalette = accentPalette("quaternary", quaternary, 2, {
    color: `oklch(from ${primaryCSSVar} ${QUATERNARY_INK_LIGHTNESS} c h)`,
    seed: primarySeed ? { ...primarySeed, l: QUATERNARY_INK_LIGHTNESS } : null,
  });

  /** Low-chroma surface scale for an accent: `neutral`'s lightness curve tinted toward that palette's hue. */
  function surfaceOf(accent: LuzPalette): LuzPalette {
    return {
      name: `surface-${accent.name}`,
      color: `oklch(from var(--${accent.name}) l calc(c * ${normalSurfaceTint}) h)`,
      seed: accent.seed
        ? { ...accent.seed, c: accent.seed.c * normalSurfaceTint }
        : null,
    };
  }

  const accentPalettes = [
    primaryPalette,
    secondaryPalette,
    tertiaryPalette,
    quaternaryPalette,
  ];
  const namedPalettes = [
    ...accentPalettes,
    neutralPalette,
    surfaceOf(secondaryPalette),
    surfaceOf(tertiaryPalette),
    surfaceOf(quaternaryPalette),
  ];
  const wheelPalettes = luzWheelPalettes(
    primaryCSSVar,
    primarySeed,
    wheelOverrides,
  );

  /** Hue for `scheme-warning`; the wheel's `yellow` slot (h=115) reads yellow-green. */
  const WARNING_HUE = 92;
  const warningSeed: OklchSeed | null = primarySeed
    ? { l: primarySeed.l, c: WHEEL_CHROMA, h: WARNING_HUE }
    : null;

  const active = buildScheme(isDark, settings, namedPalettes, accentPalettes, wheelPalettes, warningSeed);
  const other = isAuto ? buildScheme(true, settings, namedPalettes, accentPalettes, wheelPalettes, warningSeed) : undefined;
  const colors = {
    ...(other ? mergeLightDark(active.colors, other.colors) : active.colors),
    ...active.scalars,
  };
  const palettes: LuzTokens["palettes"] = {
    [isDark ? "dark" : "light"]: active.palettes,
  };
  if (other) palettes.dark = other.palettes;

  const sizeTokens: Record<string, string> = {
    ...luzSizes(normalBase, sizeRelativeToBase, radius, radiusSteps),
    ...luzTextScale(normalBase, power, sizeRelativeToBase, sizeFluidRange),
    ...luzTypeLandmarks(normalBase, power, sizeRelativeToBase, sizeFluidRange),
    ...luzSpace(normalBase, spaceSteps),
  };

  if (spacing !== undefined) sizeTokens.spacing = spacing;
  if (borderWidth !== undefined) sizeTokens["border-width"] = borderWidth;

  const tokens: LuzTokens = {
    settings: {
      selector: selector as string,
    },
    colors,
    palettes,
    sizes: sizeTokens,
    typography: { ...typography } as Partial<LuzConfig>,
  };

  const properties = generateProperties ? luzProperty(tokens) : "";

  /** Renders a flat `--name: value;` line per entry, skipping nullish values. */
  function toVariableLines(record: Record<string, unknown>): string {
    const lines: string[] = [];
    for (const [key, value] of Object.entries(record)) {
      if (value !== undefined && value !== null) {
        lines.push(`--${key}: ${value};`);
      }
    }
    return lines.join("\n");
  }

  const variables = toVariableLines({
    ...tokens.sizes,
    ...tokens.colors,
    ...tokens.typography,
    ...themeVariables(),
    ...vars,
  });

  /** Dark-scheme values of the scheme-dependent scalars (`--depth-sign`), minus any key `config.vars` sets. */
  const darkScalars = other
    ? Object.fromEntries(
        Object.entries(other.scalars).filter(
          ([key, value]) =>
            value !== active.scalars[key] && vars?.[key] === undefined,
        ),
      )
    : {};

  const colorScheme = `color-scheme: ${isAuto ? "light dark" : mode};\n    `;

  const darkBlock =
    Object.keys(darkScalars).length > 0
      ? `
  @media (prefers-color-scheme: dark) {
    ${selector} {
      ${toVariableLines(darkScalars)}
    }
  }`
      : "";

  const theme = `
  ${properties}
  ${selector} {
    ${colorScheme}${variables}
  }${darkBlock}
  `;

  return { config: effectiveConfig(settings, colors, sizeTokens), tokens, variables, properties, theme };
}
