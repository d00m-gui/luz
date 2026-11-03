import type { LuzConfig, ResolvedLuzConfig, SchemeName, ShadowName } from "./config";
import { WHEEL_HUE_NAMES } from "./tools/wheel";
import { parseColorToOklch } from "./tools/gamut";

export const LUZ_DEFAULT_CONFIG = {
  font: "sans-serif",
  "line-height": "130%",
  "heading-letter-spacing": "-0.02em",
  "font-bold-weight": 800,
  "font-weight": 400,
  "font-monospace": "monospace",
  "font-headings": "sans-serif",
  "font-emphasis": "cursive",
  base: 16,
  power: "perfect-fourth",
  primary: "#007dea",
  accent: "primary",
  mode: "dark",
  harmony: "complementary",
  neutralTint: 0,
  surfaceTint: 0.4,
  schemeChroma: 1,
  schemeLightness: {},
  borderOpacity: 0.3,
  selector: ":root",
  transition: "all ease 200ms",
  shadow: "none",
  sizeRelativeToBase: false,
  sizeFluidRange: "fixed",
  spaceSteps: 24,
  radius: 1,
  radiusSteps: 8,
  tactility: 1,
  density: 1,
  elevation: 1,
  properties: false,
  preset: "app",
  exclude: [] as const,
  vars: {},
} satisfies LuzConfig;

const PRESET_FLUID_RANGE = { app: "fixed", content: "balanced", landing: 2.4 } as const;

export function resolveConfig(config: LuzConfig = {}): LuzConfig {
  const settings: LuzConfig = { ...LUZ_DEFAULT_CONFIG };
  for (const key of Object.keys(config) as (keyof LuzConfig)[]) {
    if (config[key] !== undefined) Object.assign(settings, { [key]: config[key] });
  }
  if (config.sizeFluidRange === undefined) {
    settings.sizeFluidRange = PRESET_FLUID_RANGE[settings.preset!];
  }
  for (const key of ["tactility", "elevation"] as const) {
    const value = settings[key]!;
    if (!Number.isFinite(value) || value < 0 || value > 4) {
      throw new RangeError(`${key} must be between 0 and 4`);
    }
  }
  const lightness = settings.schemeLightness!;
  const targets = typeof lightness === "number" ? [lightness] : Object.values(lightness);
  if (targets.some(value => value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1))) {
    throw new RangeError("schemeLightness must be between 0 and 1");
  }
  if (!Object.hasOwn(SHADOW_SCALE, settings.shadow!)) throw new RangeError("Unknown shadow scale");
  return settings;
}

export const SHADOW_SCALE: Record<ShadowName, string> = {
  none: "0 0 0 0 transparent",
  sm: "0 1px 3px rgb(0 0 0 / 12%), 0 1px 2px rgb(0 0 0 / 8%)",
  md: "0 4px 12px rgb(0 0 0 / 16%), 0 2px 4px rgb(0 0 0 / 10%)",
  lg: "0 12px 32px rgb(0 0 0 / 20%), 0 4px 8px rgb(0 0 0 / 12%)",
};

export function effectiveConfig(
  settings: LuzConfig,
  colors: Record<string, string>,
  sizes: Record<string, string>,
): ResolvedLuzConfig {
  const resolved = {
    ...settings,
    neutral: colors.neutral!,
    secondary: colors.secondary!,
    tertiary: colors.tertiary!,
    quaternary: colors.quaternary!,
    background: colors.background!,
    foreground: colors.foreground!,
    borderWidth: settings.borderWidth ?? sizes["border-width"]!,
    spacing: settings.spacing ?? sizes.spacing!,
    depthSign: settings.depthSign ?? (settings.mode === "auto" ? "auto" : settings.mode === "dark" ? -0.3 : 0.3),
  } as ResolvedLuzConfig;
  for (const name of WHEEL_HUE_NAMES) resolved[name] = colors[`${name}-seed`]!;
  if (typeof settings.schemeLightness !== "number") {
    const targets = {} as Record<SchemeName, number | string>;
    for (const name of ["primary", "secondary", "tertiary", "quaternary", "neutral", "danger", "success", "warning", "info"] as const) {
      const color = colors[`scheme-${name}`]!;
      targets[name] = parseColorToOklch(color)?.l ?? color;
    }
    resolved.schemeLightness = targets;
  }
  return resolved;
}
