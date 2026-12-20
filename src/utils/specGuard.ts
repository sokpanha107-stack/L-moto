/**
 * specGuard — validation for the L-Moto data-integrity rule.
 *
 *  1. Every spec / torque / bolt length / wire gauge / wire length / pin entry
 *     must carry valid `sourceType` + `verificationStatus`.
 *  2. Draft entries must be labelled "DRAFT / UNVERIFIED"; verified entries
 *     must have a `sourceRef` and a value.
 *  3. Stock (underbone) and GP/race standards must never be mixed.
 *  4. Mode / CC / part / brand / harness mismatches are surfaced as warnings.
 */
import {
  MODE_STANDARD,
  type BuildConfig,
  type Brand,
  type EngineDef,
  type GuardWarning,
  type LabelledSource,
  type Part,
  type SourceMeta,
  type SourceType,
  type SpecStandard,
  type VerificationStatus,
  type VerificationSummary,
  type WorkbenchStep,
} from "../types/build";

const SOURCE_TYPES: SourceType[] = ["factory_manual", "brand_catalog", "verified_note"];
const STATUSES: VerificationStatus[] = ["verified", "draft_unverified"];
const DRAFT_TAG = "DRAFT / UNVERIFIED";

export function isValidSourceMeta(x: unknown): x is SourceMeta {
  if (!x || typeof x !== "object") return false;
  const m = x as Record<string, unknown>;
  return (
    SOURCE_TYPES.includes(m.sourceType as SourceType) &&
    STATUSES.includes(m.verificationStatus as VerificationStatus)
  );
}

/* ───────────── collect every sourced entry in scope ───────────── */

export function collectSourced(
  engine: EngineDef,
  standard: SpecStandard,
  selectedParts: Part[] = [],
): LabelledSource[] {
  const out: LabelledSource[] = [];
  const push = (
    path: string,
    label: string,
    kind: LabelledSource["kind"],
    meta: SourceMeta,
    empty = false,
  ) => out.push({ path, label, kind, meta, empty });

  if (standard === "stock_underbone") {
    push(`${engine.id}.stockCc`, "Stock displacement", "spec", engine.stockCc, engine.stockCc.value === null);
  } else {
    engine.ccTargets.forEach((c, i) =>
      push(`${engine.id}.ccTargets[${i}]`, `Target ${c.label}`, "cc_target", c, c.value === null),
    );
  }

  engine.specs
    .filter((s) => s.standard === standard)
    .forEach((s) => push(`${engine.id}.specs.${s.key}`, s.labelEn, "spec", s, s.value === null));

  engine.torque
    .filter((t) => t.standard === standard)
    .forEach((t) => {
      push(`${engine.id}.torque.${t.key}.torque`, `${t.fastenerEn} — torque`, "torque", t.torque, t.torque.value === null);
      push(`${engine.id}.torque.${t.key}.boltLength`, `${t.fastenerEn} — bolt length`, "bolt_length", t.boltLength, t.boltLength.value === null);
    });

  engine.lube
    .filter((l) => l.standard === standard)
    .forEach((l) => push(`${engine.id}.lube.${l.key}`, l.nameEn, "lube", l));

  (["stock", "modified"] as const).forEach((v) => {
    engine.harnesses[v].wires.forEach((w) => {
      push(`${engine.id}.${v}.wire.${w.id}`, `${w.circuit} (${v})`, "wire", w);
      push(`${engine.id}.${v}.wire.${w.id}.gauge`, `${w.circuit} gauge (${v})`, "wire_gauge", w.gauge, w.gauge.value === null);
      push(`${engine.id}.${v}.wire.${w.id}.length`, `${w.circuit} length (${v})`, "wire_length", w.length, w.length.value === null);
    });
    engine.harnesses[v].protection.forEach((p) =>
      push(`${engine.id}.${v}.protection.${p.id}`, `${p.nameEn} (${v})`, "protection", p),
    );
  });

  engine.ecuPinout.forEach((p) =>
    push(`${engine.id}.pinout.${p.id}`, `${p.signal} pin`, "pinout", p, p.pin === null),
  );

  engine.bom.forEach((b) => {
    push(`${engine.id}.bom.${b.id}`, `${b.nameEn} (${b.kind})`, "bom", b);
    push(`${engine.id}.bom.${b.id}.qty`, `${b.nameEn} quantity`, "bom_qty", b.qty, b.qty.value === null);
  });

  selectedParts.forEach((p) => push(`parts.${p.id}`, p.nameEn, "part", p));
  return out;
}

export function summarizeVerification(items: LabelledSource[]): VerificationSummary {
  const verified = items.filter((i) => i.meta.verificationStatus === "verified").length;
  return {
    total: items.length,
    verified,
    draft: items.length - verified,
    empty: items.filter((i) => i.empty).length,
  };
}

/* ───────────── main guard ───────────── */

export interface GuardCatalog {
  parts: Part[];
  brands: Brand[];
  steps: Record<string, WorkbenchStep[]>;
}

export function guardBuild(
  config: BuildConfig,
  engine: EngineDef,
  catalog: GuardCatalog,
): GuardWarning[] {
  const w: GuardWarning[] = [];
  const standard = MODE_STANDARD[config.mode];
  const selectedParts = config.selectedPartIds
    .map((id) => catalog.parts.find((p) => p.id === id))
    .filter((p): p is Part => Boolean(p));

  /* 1 ── data integrity of every in-scope entry */
  const items = collectSourced(engine, standard, selectedParts);
  const missingMeta = items.filter((i) => !isValidSourceMeta(i.meta));
  missingMeta.forEach((i) =>
    w.push({
      code: "DATA_META_MISSING",
      severity: "error",
      message: `"${i.label}" has no valid sourceType / verificationStatus.`,
      path: i.path,
    }),
  );

  items.forEach((i) => {
    if (!isValidSourceMeta(i.meta)) return;
    if (i.meta.verificationStatus === "draft_unverified" && !i.meta.note?.includes(DRAFT_TAG)) {
      w.push({
        code: "PLACEHOLDER_UNLABELLED",
        severity: "warn",
        message: `Draft entry "${i.label}" is not labelled "${DRAFT_TAG}".`,
        path: i.path,
      });
    }
    if (i.meta.verificationStatus === "verified") {
      if (!i.meta.sourceRef) {
        w.push({
          code: "VERIFIED_WITHOUT_REF",
          severity: "error",
          message: `"${i.label}" is marked verified but has no sourceRef.`,
          path: i.path,
        });
      }
      if (i.empty) {
        w.push({
          code: "VERIFIED_EMPTY_VALUE",
          severity: "error",
          message: `"${i.label}" is marked verified but has no value.`,
          path: i.path,
        });
      }
    }
  });

  /* 2 ── unverified / empty summary */
  const summary = summarizeVerification(items);
  if (summary.draft > 0) {
    w.push({
      code: "UNVERIFIED_ENTRIES",
      severity: "warn",
      message: `${summary.draft} of ${summary.total} entries in this build are ${DRAFT_TAG}. Do not use them for torque or fitment decisions.`,
    });
  }
  const emptyOf = (kind: LabelledSource["kind"]) => items.filter((i) => i.kind === kind && i.empty).length;
  const totalOf = (kind: LabelledSource["kind"]) => items.filter((i) => i.kind === kind).length;
  const emptyTorque = emptyOf("torque");
  if (emptyTorque > 0) {
    w.push({
      code: "TORQUE_NOT_ENTERED",
      severity: "warn",
      message: `${emptyTorque} of ${totalOf("torque")} torque values (Nm) are not entered yet — copy them from the ${standard === "gp_race" ? "kit maker sheet" : "factory manual"}.`,
    });
  }
  const emptyBolt = emptyOf("bolt_length");
  if (emptyBolt > 0) {
    w.push({
      code: "BOLT_LENGTH_NOT_ENTERED",
      severity: "info",
      message: `${emptyBolt} of ${totalOf("bolt_length")} bolt lengths are not entered yet.`,
    });
  }
  const emptyPins = emptyOf("pinout");
  if (emptyPins > 0) {
    w.push({
      code: "PINOUT_NOT_ENTERED",
      severity: "warn",
      message: `${emptyPins} of ${totalOf("pinout")} ECU/FI pins are not entered. Do not probe or splice until verified.`,
    });
  }

  /* 3 ── CC / mode consistency */
  if (config.mode === "stock") {
    const stock = engine.stockCc.value;
    if (stock !== null && config.targetCc !== stock) {
      w.push({
        code: "STOCK_CC_MISMATCH",
        severity: "error",
        message: `Stock mode must use the stock displacement (${stock} cc) but ${config.targetCc ?? "no"} cc is selected.`,
      });
    }
    if (selectedParts.length > 0) {
      w.push({
        code: "PARTS_IN_STOCK_MODE",
        severity: "warn",
        message: "Aftermarket parts are selected while in Stock mode. Switch to Custom / Race or clear the parts.",
      });
    }
  } else {
    const allowed = engine.ccTargets.map((c) => c.value);
    if (config.targetCc === null || !allowed.includes(config.targetCc)) {
      w.push({
        code: "CC_NOT_ALLOWED",
        severity: "error",
        message: `${config.targetCc ?? "No"} cc is not one of the Custom / Race targets for ${engine.modelEn} (${allowed.join(", ")} cc).`,
      });
    }
  }

  /* 4 ── standards must not mix (steps may only reference same-standard rows) */
  (catalog.steps[config.mode] ?? []).forEach((step) => {
    if (step.standard !== standard) {
      w.push({
        code: "STANDARD_MIX",
        severity: "error",
        message: `Step ${step.id} uses the ${step.standard} standard in ${config.mode} mode.`,
        path: `steps.${config.mode}.${step.id}`,
      });
    }
    step.torqueKeys.forEach((k) => {
      if (engine.torque.some((t) => t.key === k && t.standard === step.standard)) return;
      const other = engine.torque.some((t) => t.key === k);
      w.push({
        code: other ? "STANDARD_MIX" : "STEP_REF_MISSING",
        severity: "error",
        message: other
          ? `Step ${step.id} references torque "${k}" from a different standard (stock vs GP/race must not mix).`
          : `Step ${step.id} references unknown torque "${k}".`,
        path: `steps.${config.mode}.${step.id}.torqueKeys`,
      });
    });
    step.lubeKeys.forEach((k) => {
      if (engine.lube.some((l) => l.key === k && l.standard === step.standard)) return;
      const other = engine.lube.some((l) => l.key === k);
      w.push({
        code: other ? "STANDARD_MIX" : "STEP_REF_MISSING",
        severity: "error",
        message: other
          ? `Step ${step.id} references lube point "${k}" from a different standard.`
          : `Step ${step.id} references unknown lube point "${k}".`,
        path: `steps.${config.mode}.${step.id}.lubeKeys`,
      });
    });
  });

  /* 5 ── parts */
  const activeBrands = config.brandFilter;
  const seenCategory = new Map<string, Part>();
  selectedParts.forEach((p) => {
    if (p.platformClass !== engine.platformClass || !p.fitsEngines.includes(engine.id)) {
      w.push({
        code: "PART_PLATFORM_MISMATCH",
        severity: "error",
        message: `"${p.nameEn}" is not listed for ${engine.modelEn} (${engine.platformClass}).`,
        path: `parts.${p.id}`,
      });
    }
    if (p.standard !== standard) {
      w.push({
        code: "STANDARD_MIX",
        severity: "error",
        message: `"${p.nameEn}" uses the ${p.standard} standard but the build is ${standard}.`,
        path: `parts.${p.id}`,
      });
    }
    if (p.targetCc !== null && config.targetCc !== null && p.targetCc !== config.targetCc) {
      w.push({
        code: "PART_CC_MISMATCH",
        severity: "warn",
        message: `"${p.nameEn}" targets ${p.targetCc} cc but the build target is ${config.targetCc} cc.`,
        path: `parts.${p.id}`,
      });
    }
    if (activeBrands.length > 0 && !activeBrands.includes(p.brandId)) {
      w.push({
        code: "PART_BRAND_FILTERED",
        severity: "info",
        message: `"${p.nameEn}" is selected but its brand is hidden by the current brand filter.`,
        path: `parts.${p.id}`,
      });
    }
    const prev = seenCategory.get(p.category);
    if (prev) {
      w.push({
        code: "PART_DUPLICATE_CATEGORY",
        severity: "warn",
        message: `Two ${p.category.replace(/_/g, " ")} parts are selected ("${prev.nameEn}" and "${p.nameEn}").`,
        path: `parts.${p.id}`,
      });
    } else {
      seenCategory.set(p.category, p);
    }
  });

  /* 6 ── wiring: modified harness thinner than stock? */
  engine.harnesses.modified.wires.forEach((mw) => {
    const sw = engine.harnesses.stock.wires.find((x) => x.id === mw.id.replace("modified_", "stock_"));
    if (!sw) return;
    if (sw.gauge.value === null || mw.gauge.value === null) return;
    if (mw.gauge.value < sw.gauge.value) {
      w.push({
        code: "WIRE_GAUGE_DOWNSIZE",
        severity: "warn",
        message: `${mw.circuit}: modified gauge (${mw.gauge.value} mm²) is thinner than stock (${sw.gauge.value} mm²).`,
        path: mw.id,
      });
    }
  });
  const unknownBaseline = engine.harnesses.stock.wires.filter((x) => x.gauge.value === null).length;
  if (unknownBaseline > 0) {
    w.push({
      code: "WIRE_BASELINE_UNKNOWN",
      severity: "info",
      message: `Stock wire gauge is not entered for ${unknownBaseline} circuits, so the modified harness cannot be compared against stock.`,
    });
  }

  /* 7 ── wiring BOM */
  engine.bom.forEach((b) => {
    if (b.kind !== "material" && b.kind !== "tool") {
      w.push({
        code: "BOM_KIND_INVALID",
        severity: "error",
        message: `BOM item "${b.nameEn}" must be a material or a tool.`,
        path: `${engine.id}.bom.${b.id}`,
      });
    }
  });
  (["stock", "modified"] as const).forEach((v) => {
    engine.harnesses[v].protection.forEach((p) => {
      const supplied = engine.bom.some(
        (b) => b.kind === "material" && b.protectionId === p.id && (b.harness === "both" || b.harness === v),
      );
      if (!supplied) {
        w.push({
          code: "BOM_MISSING_PROTECTION",
          severity: "warn",
          message: `${p.nameEn} is on the ${v} checklist but no BOM material supplies it.`,
          path: `${engine.id}.${v}.protection.${p.id}`,
        });
      }
    });
  });
  const emptyQty = items.filter((i) => i.kind === "bom_qty" && i.empty).length;
  if (emptyQty > 0) {
    w.push({
      code: "BOM_QTY_NOT_ENTERED",
      severity: "info",
      message: `${emptyQty} of ${totalOf("bom_qty")} BOM quantities are not entered yet.`,
    });
  }

  /* error → warn → info */
  const order = { error: 0, warn: 1, info: 2 } as const;
  return w.sort((a, b) => order[a.severity] - order[b.severity]);
}
