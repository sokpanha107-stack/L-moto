/**
 * L-Moto Project — isolated MOCK DATA (Phase 1).
 *
 * Nothing in this file is authoritative service data.
 *  - Torque, bolt length, ECU pins and wire lengths are `null` on purpose:
 *    copy them from the factory manual / wiring diagram, then flip the entry to
 *    `verificationStatus: "verified"` and add a `sourceRef`.
 *  - A few stock figures (cc, bore, stroke, CR) are typed in as DRAFT placeholders
 *    and have NOT been checked against the manual.
 *  - Wire gauges on the *modified* harness are generic sizing placeholders, not a spec.
 *  - Parts are placeholders — no real SKUs, no real fitment claims.
 */
import type {
  Brand,
  BrandId,
  BomItem,
  BuildMode,
  CcTarget,
  EngineDef,
  EngineId,
  Harness,
  HarnessVariant,
  LubePoint,
  Measured,
  Part,
  PartCategory,
  PinoutEntry,
  PlannedEngine,
  ProtectionItem,
  SourceMeta,
  SourceType,
  SpecEntry,
  SpecStandard,
  TorqueSpec,
  V1EngineId,
  WireSpec,
  WorkbenchStep,
} from "../types/build";

/* ───────────── helpers (draft-by-default) ───────────── */

export const DRAFT_TAG = "DRAFT / UNVERIFIED";

const draft = (sourceType: SourceType, sourceRef?: string, note?: string): SourceMeta => ({
  sourceType,
  verificationStatus: "draft_unverified",
  sourceRef,
  note: note ?? `${DRAFT_TAG} — placeholder, not checked against ${sourceRef ?? "the source"}.`,
});

/** Unknown value: stays `null` until someone copies it from the source. */
const tbd = <T extends number | string = number>(
  unit: string,
  sourceType: SourceType = "factory_manual",
  sourceRef = "Factory manual",
): Measured<T> => ({
  value: null,
  unit,
  ...draft(sourceType, sourceRef, `${DRAFT_TAG} — value not entered. Copy from: ${sourceRef}.`),
});

/** Typed-in placeholder value — still DRAFT / UNVERIFIED. */
const guess = <T extends number | string = number>(
  value: T,
  unit: string,
  sourceType: SourceType,
  sourceRef: string,
  note: string,
): Measured<T> => ({
  value,
  unit,
  ...draft(sourceType, sourceRef, `${DRAFT_TAG} — ${note}`),
});

/* ───────────── brands (origin tags supplied by project owner) ───────────── */

const originNote: SourceMeta = {
  sourceType: "verified_note",
  verificationStatus: "verified",
  sourceRef: "Project owner brief — L-Moto Phase 1",
  note: "Country-of-origin tag supplied by the project owner.",
};

export const BRANDS: Brand[] = [
  { id: "uma_racing", name: "Uma Racing", country: "Malaysia", origin: originNote },
  { id: "kdr", name: "KDR", country: "Thailand", origin: originNote },
  { id: "tbs_racing", name: "TBS Racing", country: "Thailand", origin: originNote },
  { id: "sum_racing", name: "SUM Racing", country: "Vietnam", origin: originNote },
  { id: "aracer", name: "Aracer", country: "Taiwan", origin: originNote },
  { id: "rcb", name: "RCB", country: "Malaysia", origin: originNote },
];

/* ───────────── planned engines (types ready, no data yet) ───────────── */

export const PLANNED_ENGINES: PlannedEngine[] = [
  { id: "vespa_gts_300", label: "Vespa GTS 300", platformClass: "gp_scooter" },
  { id: "honda_forza_350", label: "Honda Forza 350", platformClass: "gp_scooter" },
  { id: "honda_adv_160", label: "Honda ADV 160", platformClass: "gp_scooter" },
  { id: "yamaha_r3", label: "Yamaha R3", platformClass: "sport_fairing" },
];

/* ───────────── shared builders ───────────── */

const SPEC_REF = "Maker spec sheet / factory manual — confirm before use";

function stockSpecs(v: {
  cc: number;
  bore: number;
  stroke: number;
  cr: number;
}): SpecEntry[] {
  const s = "stock_underbone" as const;
  const note = "typed from recollection of published maker figures; NOT checked against the manual.";
  return [
    { key: "displacement", labelEn: "Displacement", labelKm: "ទំហំម៉ាស៊ីន", standard: s, ...guess(v.cc, "cc", "brand_catalog", SPEC_REF, note) },
    { key: "bore", labelEn: "Bore", labelKm: "អង្កត់ផ្ចិតស៊ីឡាំង", standard: s, ...guess(v.bore, "mm", "brand_catalog", SPEC_REF, note) },
    { key: "stroke", labelEn: "Stroke", labelKm: "ដើរចុះឡើង (ស្ត្រូក)", standard: s, ...guess(v.stroke, "mm", "brand_catalog", SPEC_REF, note) },
    { key: "compression_ratio", labelEn: "Compression ratio", labelKm: "អត្រាបង្ហាប់", standard: s, ...guess(v.cr, ": 1", "brand_catalog", SPEC_REF, note) },
    { key: "valve_clearance", labelEn: "Valve clearance (cold)", labelKm: "គម្លាតស៊ុបាប (ម៉ាស៊ីនត្រជាក់)", standard: s, ...tbd<number | string>("mm") },
  ];
}

function raceSpecs(): SpecEntry[] {
  const g = "gp_race" as const;
  const ref = "Kit maker instruction sheet";
  return [
    { key: "race_cr_target", labelEn: "Compression ratio target", labelKm: "គោលដៅអត្រាបង្ហាប់", standard: g, ...tbd<number | string>(": 1", "brand_catalog", ref) },
    { key: "race_squish", labelEn: "Squish clearance target", labelKm: "គោលដៅគម្លាត Squish", standard: g, ...tbd<number | string>("mm", "brand_catalog", ref) },
    { key: "race_head_gasket", labelEn: "Head gasket thickness", labelKm: "កម្រាស់កាស្កេតក្បាល", standard: g, ...tbd<number | string>("mm", "brand_catalog", ref) },
    { key: "race_rev_limit", labelEn: "Rev limit (ECU/FI map)", labelKm: "កំណត់ជុំអតិបរមា", standard: g, ...tbd<number | string>("rpm", "verified_note", "Dyno / tuner sheet") },
  ];
}

const torqueRow = (
  key: string,
  standard: SpecStandard,
  fastenerEn: string,
  fastenerKm: string,
  tool: string,
  sequenceNote?: string,
): TorqueSpec => ({
  key,
  standard,
  fastenerEn,
  fastenerKm,
  tool,
  sequenceNote,
  torque: tbd("Nm", standard === "gp_race" ? "brand_catalog" : "factory_manual", standard === "gp_race" ? "Kit maker instruction sheet" : "Factory manual › torque table"),
  boltLength: tbd("mm", standard === "gp_race" ? "brand_catalog" : "factory_manual", "Measure with caliper / factory manual"),
  ...draft(standard === "gp_race" ? "brand_catalog" : "factory_manual", "Torque table", `${DRAFT_TAG} — fastener row only; no numbers entered yet.`),
});

function torqueTable(): TorqueSpec[] {
  const s = "stock_underbone" as const;
  const g = "gp_race" as const;
  return [
    torqueRow("spark_plug", s, "Spark plug", "ប៊ូហ្ស៊ី (Spark plug)", "Spark plug socket + Torque wrench"),
    torqueRow("cyl_head", s, "Cylinder head bolts / nuts", "ប៊ូឡុងក្បាលស៊ីឡាំង (Cylinder head)", "Torque wrench + Socket", "Cross pattern, several passes"),
    torqueRow("cyl_base", s, "Cylinder base nuts", "គ្រាប់មូលដ្ឋានស៊ីឡាំង (Cylinder base)", "Torque wrench + Socket", "Cross pattern"),
    torqueRow("exhaust_flange", s, "Exhaust flange nuts", "គ្រាប់មាត់បំពង់ផ្សែង (Exhaust flange)", "Torque wrench + Socket", "Alternate evenly"),
    torqueRow("oil_drain", s, "Oil drain bolt", "ប៊ូឡុងបង្ហូរប្រេង (Oil drain bolt)", "Torque wrench + Socket"),
    torqueRow("flywheel", s, "Flywheel nut", "គ្រាប់រឹតហ្វ្លាយវិល (Flywheel nut)", "Torque wrench + Flywheel holder"),
    torqueRow("race_head", g, "Race head studs / nuts (kit)", "ប៊ូឡុងក្បាល ឈុតរ៉េស (Race head)", "Torque wrench + Socket", "Per kit maker sequence"),
    torqueRow("race_base", g, "Big-bore cylinder base nuts (kit)", "គ្រាប់មូលដ្ឋានស៊ីឡាំង ឈុតបង្កើនស៊ីស៊ី (Big-bore base)", "Torque wrench + Socket", "Per kit maker sequence"),
    torqueRow("race_exhaust", g, "Race exhaust flange / clamp", "មាត់បំពង់ផ្សែងរ៉េស (Race exhaust)", "Torque wrench + Socket"),
  ];
}

const lubeRow = (
  key: string,
  standard: SpecStandard,
  nameEn: string,
  nameKm: string,
  lubricant: string,
  locationNote: string,
): LubePoint => ({
  key,
  standard,
  nameEn,
  nameKm,
  lubricant,
  locationNote,
  ...draft(standard === "gp_race" ? "brand_catalog" : "factory_manual", "Assembly section", `${DRAFT_TAG} — lubricant type is a generic placeholder; confirm with the manual / kit maker.`),
});

function lubeTable(): LubePoint[] {
  const s = "stock_underbone" as const;
  const g = "gp_race" as const;
  return [
    lubeRow("cyl_wall", s, "Cylinder wall & piston skirt", "ជញ្ជាំងស៊ីឡាំង និងខ្លួនពីស្តុង", "Clean engine oil", "Thin film before fitting the cylinder"),
    lubeRow("piston_rings", s, "Piston rings & ring grooves", "សង្វៀតពីស្តុង (Piston rings)", "Clean engine oil", "Light coat; stagger the ring gaps per manual"),
    lubeRow("cam_parts", s, "Camshaft lobes & journals", "ក្បាលកាម និងកន្លែងវិល (Camshaft)", "Assembly lube / grease (per manual)", "First-start protection"),
    lubeRow("o_rings", s, "O-rings & oil seals", "អូរីង និងស៊ីលប្រេង (O-rings / Seals)", "Light film of oil or grease (per manual)", "All new seals"),
    lubeRow("bolt_threads", s, "Bolt threads (where manual says so)", "ខ្សែស្រូវប៊ូឡុង (Bolt threads)", "Per factory manual", "Some fasteners must be dry — check the manual"),
    lubeRow("kit_piston_pin", g, "Piston pin & small end (kit)", "ជើងពីស្តុង (Piston pin)", "Clean engine oil", "Per kit maker sheet"),
    lubeRow("kit_cam", g, "Race camshaft lobes (if fitted)", "ក្បាលកាមរ៉េស (Race cam)", "Assembly lube (per cam maker)", "Per cam maker sheet"),
  ];
}

/* ───────────── wiring ───────────── */

const CIRCUITS: { id: string; circuit: string; from: string; to: string }[] = [
  { id: "batt_pos", circuit: "Battery +12 V main", from: "Battery / main fuse", to: "Main relay / ECU" },
  { id: "chassis_gnd", circuit: "Chassis / ECU ground", from: "ECU", to: "Frame ground" },
  { id: "inj", circuit: "Injector drive", from: "ECU", to: "Injector" },
  { id: "coil", circuit: "Ignition coil primary", from: "ECU", to: "Ignition coil" },
  { id: "fuel_pump", circuit: "Fuel pump power", from: "Relay", to: "Fuel pump" },
  { id: "tps", circuit: "Throttle position (TPS) signal", from: "TPS", to: "ECU" },
  { id: "ckp", circuit: "Crank position (CKP) signal", from: "CKP sensor", to: "ECU" },
  { id: "sensor_5v", circuit: "Sensor 5 V reference", from: "ECU", to: "Sensors" },
  { id: "sensor_gnd", circuit: "Sensor ground", from: "Sensors", to: "ECU" },
];

/** Generic sizing placeholders for the modified harness — NOT a spec. */
const MOD_GAUGE: Record<string, number> = {
  batt_pos: 1.25,
  chassis_gnd: 1.25,
  inj: 0.75,
  coil: 0.75,
  fuel_pump: 1.25,
  tps: 0.5,
  ckp: 0.5,
  sensor_5v: 0.5,
  sensor_gnd: 0.5,
};

function wireList(variant: "stock" | "modified"): WireSpec[] {
  return CIRCUITS.map((c) => ({
    id: `${variant}_${c.id}`,
    circuit: c.circuit,
    from: c.from,
    to: c.to,
    color: null,
    ...draft(
      variant === "stock" ? "factory_manual" : "verified_note",
      "Wiring diagram",
      `${DRAFT_TAG} — circuit list is a generic placeholder; confirm against the model's wiring diagram.`,
    ),
    gauge:
      variant === "stock"
        ? tbd("mm²", "factory_manual", "Wiring diagram / measure harness")
        : guess(
            MOD_GAUGE[c.id],
            "mm²",
            "verified_note",
            "Builder note",
            "generic sizing placeholder, NOT a spec. Check real current draw & fuse rating.",
          ),
    length: tbd("mm", "verified_note", "Measure on the bike"),
  }));
}

const protection = (): ProtectionItem[] => [
  {
    id: "braided_sleeving",
    nameEn: "Braided Sleeving",
    nameKm: "ស្រោមខ្សែ (Braided Sleeving)",
    useKm: "គ្របខ្សែជាបាច់ ការពារការកកិត និងឱ្យមើលទៅស្អាត",
    ...draft("verified_note", "Builder checklist"),
  },
  {
    id: "heat_shrink",
    nameEn: "Heat Shrink",
    nameKm: "ទុយោកំដៅរួម (Heat Shrink)",
    useKm: "គ្របចំណុចផ្សារ ឬចំណុចភ្ជាប់ ការពារទឹក និងចរន្តខ្លី (short)",
    ...draft("verified_note", "Builder checklist"),
  },
  {
    id: "high_temp_tape",
    nameEn: "High-Temp Tape",
    nameKm: "កាសែតទប់កម្ដៅខ្ពស់ (High-Temp Tape)",
    useKm: "រុំខ្សែដែលនៅជិតម៉ាស៊ីន ឬបំពង់ផ្សែង ដែលក្តៅខ្លាំង",
    ...draft("verified_note", "Builder checklist"),
  },
];

const harness = (variant: HarnessVariant): Harness => ({
  variant,
  label: variant === "stock" ? "Stock harness (reference)" : "Modified harness (build target)",
  wires: wireList(variant),
  protection: protection(),
});

function pinout(): PinoutEntry[] {
  const base: PinoutEntry[] = CIRCUITS.map((c) => ({
    id: `pin_${c.id}`,
    connector: "ECU connector (DRAFT — identify from wiring diagram)",
    pin: null,
    signal: c.circuit,
    wireColor: null,
    harness: "both",
    ...draft("factory_manual", "Wiring diagram › ECU connector", `${DRAFT_TAG} — pin number not entered. Do not probe or splice until verified.`),
  }));
  base.push({
    id: "pin_piggyback_tap",
    connector: "Piggyback / fuel-controller tap (optional)",
    pin: null,
    signal: "Injector signal tap (modified harness only)",
    wireColor: null,
    harness: "modified",
    ...draft("brand_catalog", "Fuel-controller maker wiring sheet", `${DRAFT_TAG} — depends on the controller brand; not entered.`),
  });
  return base;
}

/* ───────────── wiring BOM: materials (consumables) vs tools (equipment) ───────────── */

const bomRow = (
  id: string,
  kind: BomItem["kind"],
  nameEn: string,
  nameKm: string,
  spec: string,
  usedFor: string,
  qtyUnit: string,
  harness: BomItem["harness"] = "both",
  protectionId?: BomItem["protectionId"],
): BomItem => ({
  id,
  kind,
  nameEn,
  nameKm,
  spec,
  usedFor,
  harness,
  protectionId,
  qty: tbd("" + qtyUnit, "verified_note", "Measure on the bike / count at the bench"),
  ...draft("verified_note", "Workshop checklist", `${DRAFT_TAG} — generic list, quantities and sizes not entered.`),
});

function bomList(): BomItem[] {
  return [
    // Materials — used up
    bomRow("m_sleeve", "material", "Braided Sleeving", "ស្រោមខ្សែ (Braided Sleeving)", "Size to the bundle diameter", "Abrasion cover over the harness", "m", "both", "braided_sleeving"),
    bomRow("m_shrink", "material", "Heat Shrink", "ទុយោកំដៅរួម (Heat Shrink)", "Size to the joint / terminal", "Seal splices and terminals", "m", "both", "heat_shrink"),
    bomRow("m_tape", "material", "High-Temp Tape", "កាសែតទប់កម្ដៅខ្ពស់ (High-Temp Tape)", "Rated for the nearest heat source", "Wrap wires near engine / exhaust", "roll", "both", "high_temp_tape"),
    bomRow("m_wire", "material", "Automotive wire", "ខ្សែភ្លើង (Automotive wire)", "Gauge per circuit — see the harness table", "New / extended circuits", "m", "modified"),
    bomRow("m_terminals", "material", "Crimp terminals", "ក្បាលចុងខ្សែ (Crimp terminals)", "Match wire gauge and connector family", "Wire ends", "pcs", "modified"),
    bomRow("m_housings", "material", "Connector housings & seals", "ឈុតភ្ជាប់ (Connector housings)", "Match the original connector", "Rebuilt or extended connectors", "pcs", "modified"),
    bomRow("m_fuse", "material", "Inline fuse & holder", "ហ្វុយស៊ីប (Inline fuse)", "Rating per circuit — do not guess", "Protect added circuits", "pcs", "modified"),
    bomRow("m_relay", "material", "Relay", "រីឡេ (Relay)", "Coil and contact rating per load", "Switched loads", "pcs", "modified"),
    bomRow("m_solder", "material", "Solder", "សំណប៉ាហាំង (Solder)", "Electrical grade", "Splices (if soldering)", "g", "modified"),
    bomRow("m_ties", "material", "Cable ties", "ខ្សែចងប្លាស្ទិក (Cable ties)", "Size to the bundle", "Secure the harness", "pcs"),
    bomRow("m_grease", "material", "Dielectric grease", "ខ្លាញ់ការពារ (Dielectric grease)", "Connector-safe type", "Keep water out of connectors", "tube"),
    // Tools — reused
    bomRow("t_stripper", "tool", "Wire stripper", "ឧបករណ៍បកខ្សែ (Wire stripper)", "Covers the gauges used", "Strip insulation", "pcs"),
    bomRow("t_crimper", "tool", "Crimping tool", "ឧបករណ៍គៀបចុងខ្សែ (Crimping tool)", "Matches the terminal type", "Crimp terminals", "pcs", "modified"),
    bomRow("t_cutter", "tool", "Side cutter", "ឧបករណ៍កាត់ខ្សែ (Side cutter)", "—", "Cut wire and ties", "pcs"),
    bomRow("t_iron", "tool", "Soldering iron", "ដែកផ្សារ (Soldering iron)", "—", "Splices (if soldering)", "pcs", "modified"),
    bomRow("t_heatgun", "tool", "Heat gun", "កាំភ្លើងកំដៅ (Heat gun)", "—", "Shrink the heat shrink", "pcs"),
    bomRow("t_meter", "tool", "Multimeter", "ម៉ាស៊ីនវាស់ភ្លើង (Multimeter)", "—", "Continuity and voltage checks", "pcs"),
    bomRow("t_release", "tool", "Terminal release tool", "ឧបករណ៍ដកចុងខ្សែ (Terminal release tool)", "Matches the connector family", "Remove pins from housings", "pcs"),
    bomRow("t_marker", "tool", "Label marker", "ម៉ាកឃើរសរសេរស្លាក (Label marker)", "—", "Label wires before removal", "pcs"),
  ];
}

/* ───────────── engines ───────────── */

function ccTargets(values: number[]): CcTarget[] {
  return values.map((cc) => ({
    label: `${cc} cc`,
    value: cc,
    unit: "cc",
    ...draft("brand_catalog", "Kit maker catalog", `${DRAFT_TAG} — target size offered as a selectable option only; confirm kit availability & fitment with the maker.`),
  }));
}

export const ENGINES: EngineDef[] = [
  {
    id: "honda_wave_125_fi",
    makerEn: "Honda",
    modelEn: "Wave 125 FI",
    platformClass: "underbone",
    variantNote:
      "DRAFT / UNVERIFIED — confirm model year and market variant before using any figure (engine code, ECU part no.).",
    stockCc: guess(124.8, "cc", "brand_catalog", SPEC_REF, "typed from recollection of published maker figures; NOT checked against the manual."),
    ccTargets: ccTargets([130, 150, 170]),
    specs: [
      ...stockSpecs({ cc: 124.8, bore: 52.4, stroke: 57.9, cr: 9.3 }),
      ...raceSpecs(),
    ],
    torque: torqueTable(),
    lube: lubeTable(),
    harnesses: { stock: harness("stock"), modified: harness("modified") },
    ecuPinout: pinout(),
    bom: bomList(),
    glbUrl: null,
  },
  {
    id: "yamaha_exciter_150",
    makerEn: "Yamaha",
    modelEn: "Exciter 150",
    platformClass: "underbone",
    variantNote:
      "DRAFT / UNVERIFIED — Exciter 150 has more than one generation/fuel-system variant. Confirm model year and whether it is carburetor or FI before using the ECU/FI pinout.",
    stockCc: guess(149.8, "cc", "brand_catalog", SPEC_REF, "typed from recollection of published maker figures; NOT checked against the manual."),
    ccTargets: ccTargets([155, 175, 190]),
    specs: [
      ...stockSpecs({ cc: 149.8, bore: 57.0, stroke: 58.7, cr: 10.4 }),
      ...raceSpecs(),
    ],
    torque: torqueTable(),
    lube: lubeTable(),
    harnesses: { stock: harness("stock"), modified: harness("modified") },
    ecuPinout: pinout(),
    bom: bomList(),
    glbUrl: null,
  },
];

/* ───────────── parts (PLACEHOLDERS — no real SKUs / fitment claims) ───────────── */

export const CATEGORY_LABEL: Record<PartCategory, string> = {
  big_bore_kit: "Big-bore kit",
  cylinder_head: "Cylinder head",
  camshaft: "Camshaft",
  exhaust: "Exhaust",
  fi_module: "FI / ECU module",
  clutch: "Clutch",
  brake_suspension: "Brake / suspension",
};

const SHORT: Record<V1EngineId, string> = {
  honda_wave_125_fi: "Wave 125 FI",
  yamaha_exciter_150: "Exciter 150",
};

function part(
  brandId: BrandId,
  category: PartCategory,
  engine: V1EngineId,
  targetCc: number | null,
): Part {
  const brand = BRANDS.find((b) => b.id === brandId)!;
  return {
    id: `${brandId}__${category}__${engine}`,
    brandId,
    category,
    nameEn: `${brand.name} ${CATEGORY_LABEL[category]} — ${SHORT[engine]}${targetCc ? ` (${targetCc} cc)` : ""} [PLACEHOLDER]`,
    fitsEngines: [engine],
    platformClass: "underbone",
    standard: "gp_race",
    targetCc,
    ...draft("brand_catalog", `${brand.name} catalog`, `${DRAFT_TAG} — placeholder entry. Not a real SKU; fitment not confirmed.`),
  };
}

export const PARTS: Part[] = [
  part("uma_racing", "big_bore_kit", "honda_wave_125_fi", 150),
  part("uma_racing", "big_bore_kit", "yamaha_exciter_150", 175),
  part("kdr", "exhaust", "honda_wave_125_fi", null),
  part("kdr", "exhaust", "yamaha_exciter_150", null),
  part("tbs_racing", "big_bore_kit", "honda_wave_125_fi", 170),
  part("tbs_racing", "camshaft", "yamaha_exciter_150", null),
  part("sum_racing", "camshaft", "honda_wave_125_fi", null),
  part("sum_racing", "big_bore_kit", "yamaha_exciter_150", 155),
  part("aracer", "fi_module", "honda_wave_125_fi", null),
  part("aracer", "fi_module", "yamaha_exciter_150", null),
  part("rcb", "brake_suspension", "honda_wave_125_fi", null),
  part("rcb", "brake_suspension", "yamaha_exciter_150", null),
];

/* ───────────── workbench steps (natural Khmer, English terms in parentheses) ───────────── */

const procSource = (): SourceMeta =>
  draft("verified_note", "Workshop procedure", `${DRAFT_TAG} — generic procedure text. Always follow the factory manual / kit maker sheet.`);

const STOCK_STEPS: WorkbenchStep[] = [
  {
    id: "A",
    standard: "stock_underbone",
    titleKm: "ត្រៀមខ្លួន និងសុវត្ថិភាព",
    titleEn: "Prep & Safety",
    actionsKm: [
      "បិទសោម៉ូតូ (Key OFF) ហើយទុកឱ្យម៉ាស៊ីនត្រជាក់ទាំងស្រុងសិន។",
      "ដោះខ្សែអវិជ្ជមាននៃអាគុយ (Battery negative) ចេញមុនគេ។",
      "ដាក់ម៉ូតូលើជើងទម្រ (Paddock stand) ឱ្យឈរនឹង មិនរង្គើ។",
      "ត្រៀមឧបករណ៍៖ Torque wrench, ឈុតក្បាលសោ (Socket set) និងប្រអប់ដាក់ប៊ូឡុង (Bolt tray)។",
      "ថតរូបខ្សែភ្លើង និងបំពង់ទាំងអស់ មុនពេលដោះអ្វីមួយ។",
    ],
    doKm: "ថតរូប ហើយបិទស្លាកលើខ្សែ និងបំពង់ (Label wires & hoses) មុនដោះ។",
    whyKm: "ដើម្បីកុំភ្លេចទីតាំងពេលដំឡើងវិញ និងកុំភ្ជាប់ខុសរន្ធ (Connector)។",
    toolsEn: ["Torque wrench", "Socket set", "Bolt tray", "Phone camera / labels"],
    torqueKeys: [],
    lubeKeys: [],
    source: procSource(),
  },
  {
    id: "B",
    standard: "stock_underbone",
    titleKm: "ដោះ និងត្រួតពិនិត្យ",
    titleEn: "Remove & Inspect",
    actionsKm: [
      "ដោះគម្របតួ (Body panels) ដើម្បីចូលដល់ម៉ាស៊ីន ហើយដាក់ក្នុងកន្លែងស្អាត។",
      "បង្ហូរប្រេងម៉ាស៊ីន (Engine oil) ចេញ ហើយមើលថាមានកម្ទេចដែក (Metal particles) ឬអត់។",
      "ដោះបំពង់ផ្សែង (Exhaust) រួចដោះគម្របក្បាលស៊ីឡាំង (Cylinder head cover)។",
      "ត្រួតពិនិត្យស៊ីឡាំង (Cylinder) ពីស្តុង (Piston) និងច្រវាក់ពេលវេលា (Timing chain) ថាមានស្នាមរបូស ឬសឹកខុសធម្មតាឬទេ។",
      "ដោះឧបករណ៍ចាប់សញ្ញា (Sensors) ដោយថ្នមៗ ព្រោះវាខូចងាយ។",
    ],
    doKm: "លាងសម្អាតផ្ទៃប៉ះគ្នា (Mating surfaces) ឱ្យស្អាត និងរាបស្មើ ដោយមិនធ្វើឱ្យរបូស។",
    whyKm: "ផ្ទៃកខ្វក់ ឬរបូស ធ្វើឱ្យប្រេង ឬឧស្ម័នលេច (Leak) តាមកាស្កេត (Gasket)។",
    toolsEn: ["Oil drain pan", "Socket set", "Plastigauge / caliper (inspection)", "Clean rags"],
    torqueKeys: ["oil_drain", "exhaust_flange"],
    lubeKeys: [],
    source: procSource(),
  },
  {
    id: "C",
    standard: "stock_underbone",
    titleKm: "ដំឡើង និងរឹតតាមលំដាប់",
    titleEn: "Install & Torque",
    actionsKm: [
      "ប្រើកាស្កេត (Gasket) និងអូរីង (O-ring) ថ្មីជានិច្ច។",
      "លាបប្រេង ឬខ្លាញ់ត្រឹមត្រូវតាមចំណុចក្នុងបញ្ជី (Oil / grease points)។",
      "រឹតប៊ូឡុងជាច្រើនដង ចាប់ពីស្រាលទៅធ្ងន់ តាមលំដាប់ឈើឆ្កាង (Cross pattern)។",
      "ប្រើតម្លៃកម្លាំងរឹត (Torque, Nm) ពីសៀវភៅណែនាំរបស់រោងចក្រ (Factory manual) ប៉ុណ្ណោះ។",
      "ភ្ជាប់ខ្សែ និងបំពង់ត្រឡប់វិញតាមរូបថត ហើយភ្ជាប់អាគុយវិញចុងក្រោយគេ។",
    ],
    doKm: "ប្រើ Torque wrench ហើយរឹតតាមលំដាប់ឈើឆ្កាង (Cross pattern) ជាច្រើនជំហាន។",
    whyKm: "ការរឹតមិនស្មើធ្វើឱ្យក្បាលស៊ីឡាំងកោង (Warp) ឬប៊ូឡុងដាច់ (Bolt stretch / break)។",
    toolsEn: ["Torque wrench", "Socket set", "New gasket set", "Assembly lube"],
    torqueKeys: ["spark_plug", "cyl_head", "cyl_base", "exhaust_flange", "flywheel"],
    lubeKeys: ["cyl_wall", "piston_rings", "cam_parts", "o_rings", "bolt_threads"],
    source: procSource(),
  },
];

const RACE_STEPS: WorkbenchStep[] = [
  {
    id: "A",
    standard: "gp_race",
    titleKm: "ត្រៀមខ្លួន និងពិនិត្យឈុត (Race prep)",
    titleEn: "Prep & Kit Check",
    actionsKm: [
      "បិទសោម៉ូតូ (Key OFF) ទុកឱ្យម៉ាស៊ីនត្រជាក់ ហើយដោះខ្សែអវិជ្ជមានអាគុយ (Battery negative)។",
      "អានសន្លឹកណែនាំរបស់ម៉ាកផលិត (Kit maker instructions) ឱ្យចប់ មុនបើកប្រអប់ឈុត។",
      "ផ្ទៀងផ្ទាត់ទំហំស៊ីស៊ីគោលដៅ (Target cc) ឱ្យត្រូវនឹងឈុតដែលបានជ្រើស។",
      "ត្រៀមឧបករណ៍៖ Torque wrench, Caliper, Dial gauge និងឧបករណ៍វាស់ Squish។",
      "ថតរូប និងបិទស្លាកខ្សែ និងបំពង់ទាំងអស់ មុនដោះ។",
    ],
    doKm: "កត់ទំហំស៊ីស៊ីគោលដៅ (Target cc) និងម៉ាកឈុត ចូលក្នុងរបាយការណ៍ (Build Report) មុនចាប់ផ្តើម។",
    whyKm: "ស្តង់ដាររ៉េស (GP race) មិនដូចស្តង់ដារស្តុកទេ។ កុំយកតម្លៃស្តុក (Stock underbone) មកប្រើជំនួស។",
    toolsEn: ["Torque wrench", "Caliper", "Dial gauge", "Squish measuring tool"],
    torqueKeys: [],
    lubeKeys: [],
    source: procSource(),
  },
  {
    id: "B",
    standard: "gp_race",
    titleKm: "ដោះ វាស់ និងកត់ត្រា",
    titleEn: "Remove, Measure & Record",
    actionsKm: [
      "ដោះបំពង់ផ្សែង (Exhaust) ក្បាលស៊ីឡាំង (Cylinder head) និងស៊ីឡាំងស្តុក (Stock cylinder)។",
      "ត្រួតពិនិត្យតួម៉ាស៊ីន (Crankcase) និងផ្ទៃប៉ះគ្នា (Mating surfaces) ថាមានរបូស ឬប្រេះឬទេ។",
      "វាស់គម្លាត Squish (Squish clearance) និងអត្រាបង្ហាប់ (Compression ratio) ហើយកត់ទុក។",
      "ពិនិត្យថាឈុតថ្មី (Kit) សម្រួលចូលគ្នាបាន ដោយមិនបង្ខំ។",
    ],
    doKm: "កត់តម្លៃដែលវាស់បានជាក់ស្តែងទាំងអស់ ចូលក្នុងរបាយការណ៍ (Build Report)។",
    whyKm: "ម៉ាកផ្សេងគ្នាមានតម្លៃខុសគ្នា ហើយតម្លៃដែលវាស់បានជាមូលដ្ឋានសម្រាប់ដំឡើងកំណត់ម៉ាស៊ីន (Tuning)។",
    toolsEn: ["Caliper", "Dial gauge", "Squish measuring tool", "Clean rags"],
    torqueKeys: ["race_exhaust"],
    lubeKeys: [],
    source: procSource(),
  },
  {
    id: "C",
    standard: "gp_race",
    titleKm: "ដំឡើងឈុត និងរឹតតាមសន្លឹកម៉ាក",
    titleEn: "Install Kit & Torque per Maker",
    actionsKm: [
      "ដំឡើងឈុតបង្កើនស៊ីស៊ី (Big-bore kit) តាមសន្លឹកណែនាំរបស់ម៉ាកផលិតប៉ុណ្ណោះ។",
      "លាបប្រេង ឬខ្លាញ់តាមចំណុចក្នុងបញ្ជី (Oil / grease points)។",
      "រឹតតាមលំដាប់ដែលម៉ាកកំណត់ (Maker sequence) ជាច្រើនជំហាន ដោយប្រើ Torque wrench។",
      "ភ្ជាប់ខ្សែ និងបំពង់វិញ ហើយភ្ជាប់អាគុយចុងក្រោយគេ។",
      "ផ្ទៀងផ្ទាត់កំណត់ ECU / FI ឱ្យត្រូវនឹងស៊ីស៊ីថ្មី មុនចាប់ម៉ាស៊ីន។",
    ],
    doKm: "យកតម្លៃ Torque (Nm) ពីសន្លឹកម៉ាកផលិត ហើយចម្លងចូលតារាង រួចសម្គាល់ថា «បានផ្ទៀងផ្ទាត់» (Verified)។",
    whyKm: "ម៉ាស៊ីនរ៉េសរងកម្លាំងខ្លាំង។ តម្លៃរឹតខុស ឬលំដាប់ខុស អាចធ្វើឱ្យម៉ាស៊ីនខូចធ្ងន់ធ្ងរ។",
    toolsEn: ["Torque wrench", "Socket set", "Kit maker sheet", "Assembly lube"],
    torqueKeys: ["race_head", "race_base", "race_exhaust"],
    lubeKeys: ["kit_piston_pin", "kit_cam"],
    source: procSource(),
  },
];

export const WORKBENCH_STEPS: Record<BuildMode, WorkbenchStep[]> = {
  stock: STOCK_STEPS,
  custom_race: RACE_STEPS,
};

/* ───────────── registry lookups (kept next to the data) ───────────── */

export const ENGINE_IDS: EngineId[] = ENGINES.map((e) => e.id);

export function getEngine(id: string): EngineDef | undefined {
  return ENGINES.find((e) => e.id === id);
}
