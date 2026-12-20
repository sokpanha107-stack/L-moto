/**
 * L-Moto Project — core domain types (Phase 1).
 *
 * DATA INTEGRITY RULE
 * Every spec, torque (Nm), bolt length, wire gauge, wire length and ECU/FI pin
 * carries `sourceType` + `verificationStatus` (see SourceMeta). Authoritative
 * numbers are never invented: unknown values are `null` and every placeholder is
 * labelled "DRAFT / UNVERIFIED".
 */

/* ───────────── provenance ───────────── */

export type SourceType = "factory_manual" | "brand_catalog" | "verified_note";
export type VerificationStatus = "verified" | "draft_unverified";

export interface SourceMeta {
  sourceType: SourceType;
  verificationStatus: VerificationStatus;
  /** Where the value comes from / must be checked, e.g. "Service manual › Cylinder head". Required once verified. */
  sourceRef?: string;
  /** Free note. Every draft entry must contain the text "DRAFT / UNVERIFIED". */
  note?: string;
}

/** A number/string with a unit that may still be unknown (`null`). */
export interface Measured<T extends number | string = number> extends SourceMeta {
  value: T | null;
  unit: string;
}

/* ───────────── modes & standards ───────────── */

export type BuildMode = "stock" | "custom_race";

/**
 * Which rule-book a number belongs to. Stock underbone factory data and
 * GP/race targets must never be mixed (enforced by specGuard).
 */
export type SpecStandard = "stock_underbone" | "gp_race";

export const MODE_STANDARD: Record<BuildMode, SpecStandard> = {
  stock: "stock_underbone",
  custom_race: "gp_race",
};

/** Platform class — lets Vespa/Forza/ADV (gp_scooter) and R3 (sport_fairing) be added later. */
export type PlatformClass = "underbone" | "gp_scooter" | "sport_fairing";

/* ───────────── engines ───────────── */

export type V1EngineId = "honda_wave_125_fi" | "yamaha_exciter_150";
export type PlannedEngineId =
  | "vespa_gts_300"
  | "honda_forza_350"
  | "honda_adv_160"
  | "yamaha_r3";
export type EngineId = V1EngineId | PlannedEngineId;

export interface PlannedEngine {
  id: PlannedEngineId;
  label: string;
  platformClass: PlatformClass;
}

export interface SpecEntry extends Measured<number | string> {
  key: string;
  labelEn: string;
  labelKm: string;
  standard: SpecStandard;
}

/** A selectable Custom/Race target displacement (value in cc). */
export interface CcTarget extends Measured<number> {
  /** Short label shown on the chip, e.g. "150 cc". */
  label: string;
}

export interface TorqueSpec extends SourceMeta {
  key: string;
  standard: SpecStandard;
  fastenerEn: string;
  fastenerKm: string;
  /** Nm — `value: null` until copied from the factory manual. */
  torque: Measured<number>;
  /** mm — `value: null` until measured / copied. */
  boltLength: Measured<number>;
  tool: string;
  sequenceNote?: string;
}

export interface LubePoint extends SourceMeta {
  key: string;
  standard: SpecStandard;
  nameEn: string;
  nameKm: string;
  lubricant: string;
  locationNote: string;
}

/* ───────────── workbench ───────────── */

export type StepId = "A" | "B" | "C";

export interface WorkbenchStep {
  id: StepId;
  standard: SpecStandard;
  /** Natural Khmer with English terms in parentheses. */
  titleKm: string;
  titleEn: string;
  actionsKm: string[];
  doKm: string;
  whyKm: string;
  toolsEn: string[];
  /** Keys into EngineDef.torque (same `standard` only). */
  torqueKeys: string[];
  /** Keys into EngineDef.lube (same `standard` only). */
  lubeKeys: string[];
  /** Provenance of the procedure text itself. */
  source: SourceMeta;
}

/* ───────────── wiring ───────────── */

export type HarnessVariant = "stock" | "modified";
export type ProtectionId = "braided_sleeving" | "heat_shrink" | "high_temp_tape";

export interface WireSpec extends SourceMeta {
  id: string;
  circuit: string;
  from: string;
  to: string;
  /** Insulation colour, `null` = not yet confirmed. */
  color: string | null;
  /** mm² */
  gauge: Measured<number>;
  /** mm */
  length: Measured<number>;
}

export interface ProtectionItem extends SourceMeta {
  id: ProtectionId;
  nameEn: string;
  nameKm: string;
  useKm: string;
}

export interface Harness {
  variant: HarnessVariant;
  label: string;
  wires: WireSpec[];
  protection: ProtectionItem[];
}

/* ───────────── wiring BOM (Phase 2) ───────────── */

export type BomKind = "material" | "tool";

export interface BomItem extends SourceMeta {
  id: string;
  /** material = consumable that gets used up; tool = workshop equipment that is reused. */
  kind: BomKind;
  nameEn: string;
  nameKm: string;
  /** Generic sizing note — never a made-up number. */
  spec: string;
  usedFor: string;
  /** Quantity needed; `value: null` until measured on the real harness. */
  qty: Measured<number>;
  harness: HarnessVariant | "both";
  /** Links a material to the protection checklist item it supplies. */
  protectionId?: ProtectionId;
}

export interface PinoutEntry extends SourceMeta {
  id: string;
  connector: string;
  /** Pin number/label, `null` = not yet taken from the wiring diagram. */
  pin: string | null;
  signal: string;
  wireColor: string | null;
  harness: HarnessVariant | "both";
}

/* ───────────── engine definition ───────────── */

export interface EngineDef {
  id: V1EngineId;
  makerEn: string;
  modelEn: string;
  platformClass: PlatformClass;
  /** Model-year / fuel-system caveat shown in Setup. */
  variantNote: string;
  stockCc: Measured<number>;
  /** Custom/Race target displacements (gp_race standard). */
  ccTargets: CcTarget[];
  specs: SpecEntry[];
  torque: TorqueSpec[];
  lube: LubePoint[];
  harnesses: Record<HarnessVariant, Harness>;
  ecuPinout: PinoutEntry[];
  bom: BomItem[];
  /** Reserved 3D model (.glb). `null` until an asset exists. */
  glbUrl: string | null;
}

/* ───────────── brands & parts ───────────── */

export type BrandId = "uma_racing" | "kdr" | "tbs_racing" | "sum_racing" | "aracer" | "rcb";
export type CountryOfOrigin = "Malaysia" | "Thailand" | "Vietnam" | "Taiwan";

export interface Brand {
  id: BrandId;
  name: string;
  country: CountryOfOrigin;
  /** Provenance of the origin tag. */
  origin: SourceMeta;
}

export type PartCategory =
  | "big_bore_kit"
  | "cylinder_head"
  | "camshaft"
  | "exhaust"
  | "fi_module"
  | "clutch"
  | "brake_suspension";

export interface Part extends SourceMeta {
  id: string;
  brandId: BrandId;
  category: PartCategory;
  nameEn: string;
  fitsEngines: EngineId[];
  platformClass: PlatformClass;
  standard: SpecStandard;
  /** Displacement this part is meant for (big-bore kits); `null` = not CC-specific. */
  targetCc: number | null;
}

/* ───────────── build config ───────────── */

export interface BuildConfig {
  engineId: V1EngineId;
  mode: BuildMode;
  /** Selected displacement in cc. Stock = stock cc; Race = one of engine.ccTargets. */
  targetCc: number | null;
  /** Empty array = show all brands. */
  brandFilter: BrandId[];
  selectedPartIds: string[];
}

/* ───────────── guard ───────────── */

export type GuardSeverity = "error" | "warn" | "info";

export interface GuardWarning {
  code: string;
  severity: GuardSeverity;
  message: string;
  path?: string;
}

export type SourcedKind =
  | "spec"
  | "cc_target"
  | "torque"
  | "bolt_length"
  | "wire"
  | "wire_gauge"
  | "wire_length"
  | "pinout"
  | "lube"
  | "procedure"
  | "part"
  | "protection"
  | "bom"
  | "bom_qty";

export interface LabelledSource {
  path: string;
  label: string;
  kind: SourcedKind;
  meta: SourceMeta;
  /** True when the entry has no value yet (null). */
  empty: boolean;
}

export interface VerificationSummary {
  total: number;
  verified: number;
  draft: number;
  empty: number;
}
