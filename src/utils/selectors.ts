import { ENGINES, PARTS, BRANDS, WORKBENCH_STEPS, getEngine } from "../data/mockBuilds";
import {
  MODE_STANDARD,
  type BrandId,
  type BuildConfig,
  type BuildMode,
  type EngineDef,
  type Part,
  type V1EngineId,
} from "../types/build";

export const DEFAULT_CONFIG: BuildConfig = {
  engineId: "honda_wave_125_fi",
  mode: "stock",
  targetCc: ENGINES[0].stockCc.value,
  brandFilter: [],
  selectedPartIds: [],
};

export function engineOf(config: BuildConfig): EngineDef {
  return getEngine(config.engineId) ?? ENGINES[0];
}

export function partsForEngine(engineId: V1EngineId, brandFilter: BrandId[]): Part[] {
  return PARTS.filter(
    (p) =>
      p.fitsEngines.includes(engineId) &&
      (brandFilter.length === 0 || brandFilter.includes(p.brandId)),
  );
}

export function selectedParts(config: BuildConfig): Part[] {
  return config.selectedPartIds
    .map((id) => PARTS.find((p) => p.id === id))
    .filter((p): p is Part => Boolean(p));
}

export function brandName(id: BrandId): string {
  return BRANDS.find((b) => b.id === id)?.name ?? id;
}

export function stepsFor(mode: BuildMode) {
  return WORKBENCH_STEPS[mode];
}

export function standardOf(config: BuildConfig) {
  return MODE_STANDARD[config.mode];
}

/** Apply a partial change and keep the config internally consistent. */
export function applyConfigChange(prev: BuildConfig, patch: Partial<BuildConfig>): BuildConfig {
  const next: BuildConfig = { ...prev, ...patch };
  const engine = getEngine(next.engineId) ?? ENGINES[0];
  next.engineId = engine.id;

  const engineChanged = patch.engineId !== undefined && patch.engineId !== prev.engineId;
  const modeChanged = patch.mode !== undefined && patch.mode !== prev.mode;

  if (engineChanged || modeChanged) {
    next.targetCc =
      next.mode === "stock" ? engine.stockCc.value : engine.ccTargets[0]?.value ?? null;
  }
  if (next.mode === "stock") {
    next.targetCc = engine.stockCc.value;
    next.selectedPartIds = [];
  } else {
    next.selectedPartIds = next.selectedPartIds.filter((id) =>
      PARTS.find((p) => p.id === id)?.fitsEngines.includes(engine.id),
    );
  }
  return next;
}

/** Validate a config read from localStorage. */
export function sanitizeConfig(raw: unknown): BuildConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_CONFIG;
  const r = raw as Partial<BuildConfig>;
  const engine = getEngine(String(r.engineId));
  if (!engine) return DEFAULT_CONFIG;
  const mode: BuildMode = r.mode === "custom_race" ? "custom_race" : "stock";
  return applyConfigChange(
    { ...DEFAULT_CONFIG, engineId: engine.id, mode },
    {
      targetCc: typeof r.targetCc === "number" ? r.targetCc : null,
      brandFilter: Array.isArray(r.brandFilter)
        ? r.brandFilter.filter((b): b is BrandId => BRANDS.some((x) => x.id === b))
        : [],
      selectedPartIds: Array.isArray(r.selectedPartIds)
        ? r.selectedPartIds.filter((x): x is string => typeof x === "string")
        : [],
    },
  );
}
