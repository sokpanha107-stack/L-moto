/**
 * Lightweight 2D SVG diagram cards (Phase 2). Pure SVG, no libraries.
 * All three are schematics — NOT scale drawings and NOT service data.
 */
import { BRANDS, CATEGORY_LABEL } from "../data/mockBuilds";
import type { BuildConfig, EngineDef, HarnessVariant, Part, StepId, VerificationSummary } from "../types/build";
import { Card } from "./ui";

const C = {
  panel: "#1e293b",
  panel2: "#334155",
  line: "#64748b",
  text: "#e2e8f0",
  muted: "#94a3b8",
  amber: "#f59e0b",
  dark: "#0f172a",
};

/* ───────────── Setup: engine + part badges ───────────── */

export function EngineBadgeCard({
  engine,
  config,
  parts,
  summary,
}: {
  engine: EngineDef;
  config: BuildConfig;
  parts: Part[];
  summary: VerificationSummary;
}) {
  const race = config.mode === "custom_race";
  const shown = parts.slice(0, 6);
  const extra = parts.length - shown.length;
  const rows = Math.ceil(shown.length / 2);
  const height = 120 + (shown.length ? 28 + rows * 38 : 0) + (extra > 0 ? 20 : 0);
  const draft = summary.draft > 0;

  return (
    <Card title="Build badge" subtitle="Quick visual of the current selection">
      <svg
        viewBox={`0 0 360 ${height}`}
        className="w-full"
        role="img"
        aria-label={`${engine.makerEn} ${engine.modelEn}, ${race ? "Custom / Race" : "Stock"}, ${config.targetCc ?? "unknown"} cc, ${parts.length} parts selected`}
      >
        <title>{`${engine.makerEn} ${engine.modelEn} build badge`}</title>
        {/* engine badge */}
        <rect x="4" y="4" width="352" height="104" rx="16" fill={C.panel} stroke={race ? C.amber : C.line} strokeWidth="2" />
        {/* tiny engine icon */}
        <g transform="translate(20 28)" fill="none" stroke={C.amber} strokeWidth="3" strokeLinejoin="round">
          <rect x="6" y="14" width="40" height="34" rx="4" />
          <rect x="12" y="0" width="28" height="14" rx="3" />
          <circle cx="26" cy="36" r="8" />
        </g>
        <text x="86" y="40" fill={C.muted} fontSize="12">{engine.makerEn.toUpperCase()}</text>
        <text x="86" y="64" fill={C.text} fontSize="22" fontWeight="700">{engine.modelEn}</text>
        <g fontSize="11" fontWeight="700">
          <rect x="86" y="74" width="92" height="22" rx="11" fill={race ? C.amber : C.panel2} />
          <text x="132" y="89" textAnchor="middle" fill={race ? C.dark : C.text}>
            {race ? "CUSTOM / RACE" : "STOCK"}
          </text>
          <rect x="186" y="74" width="74" height="22" rx="11" fill={C.panel2} />
          <text x="223" y="89" textAnchor="middle" fill={C.text}>{config.targetCc ?? "?"} cc</text>
          <rect x="268" y="74" width="76" height="22" rx="11" fill={C.panel2} />
          <text x="306" y="89" textAnchor="middle" fill={C.text}>{engine.platformClass}</text>
        </g>
        {draft && (
          <text x="344" y="30" textAnchor="end" fill={C.amber} fontSize="10" fontWeight="700">⚠ DRAFT / UNVERIFIED</text>
        )}

        {/* part badges */}
        {shown.length > 0 && (
          <text x="8" y="134" fill={C.muted} fontSize="11" fontWeight="700">SELECTED PARTS</text>
        )}
        {shown.map((p, i) => {
          const brand = BRANDS.find((b) => b.id === p.brandId)!;
          const x = 4 + (i % 2) * 180;
          const y = 142 + Math.floor(i / 2) * 38;
          return (
            <g key={p.id}>
              <rect x={x} y={y} width="172" height="32" rx="10" fill={C.panel} stroke={C.line} strokeDasharray={p.verificationStatus === "verified" ? undefined : "4 3"} />
              <text x={x + 10} y={y + 14} fill={C.text} fontSize="11" fontWeight="700">{brand.name} · {brand.country}</text>
              <text x={x + 10} y={y + 26} fill={C.muted} fontSize="10">
                {CATEGORY_LABEL[p.category]}{p.targetCc ? ` · ${p.targetCc} cc` : ""}
              </text>
            </g>
          );
        })}
        {extra > 0 && (
          <text x="8" y={height - 6} fill={C.muted} fontSize="11">+{extra} more</text>
        )}
      </svg>
      {!race && (
        <p className="mt-1 text-xs text-slate-400">Parts appear here in Custom / Race mode. Dashed outline = unverified.</p>
      )}
    </Card>
  );
}

/* ───────────── Workbench: block / piston / head / cam layout ───────────── */

export type Region = "head" | "cam" | "block" | "piston" | "case";

export const HIGHLIGHT: Record<StepId, Region[]> = {
  A: [],
  B: ["head", "cam", "block", "piston"],
  C: ["head", "cam", "block", "piston", "case"],
};

export function EngineLayoutCard({ step, config }: { step: StepId; config: BuildConfig }) {
  const hot = HIGHLIGHT[step];
  const on = (r: Region) => hot.includes(r);
  const stroke = (r: Region) => (on(r) ? C.amber : C.line);
  const sw = (r: Region) => (on(r) ? 3 : 1.5);
  const showBolts = step === "C";

  const label = (y: number, text: string, r: Region) => (
    <g key={text}>
      <line x1="232" y1={y} x2="248" y2={y} stroke={on(r) ? C.amber : C.line} strokeWidth="1.5" />
      <text x="252" y={y + 4} fill={on(r) ? C.amber : C.muted} fontSize="12" fontWeight={on(r) ? 700 : 400}>
        {text}
      </text>
    </g>
  );

  return (
    <Card
      title="Engine layout"
      subtitle={`Schematic, not to scale · ${config.mode === "stock" ? "Stock" : `Race ${config.targetCc ?? "?"} cc`} · Step ${step}`}
    >
      <svg viewBox="0 0 360 300" className="mx-auto w-full max-w-md" role="img" aria-label="Schematic of crankcase, cylinder block, piston, cylinder head and camshaft">
        <title>Engine layout schematic</title>
        {/* crankcase + crank */}
        <rect x="60" y="226" width="200" height="58" rx="10" fill={C.panel} stroke={stroke("case")} strokeWidth={sw("case")} />
        <circle cx="160" cy="255" r="20" fill={C.dark} stroke={C.line} strokeWidth="1.5" />
        <circle cx="160" cy="255" r="4" fill={C.line} />
        {/* cylinder block */}
        <rect x="96" y="120" width="128" height="106" rx="6" fill={C.panel} stroke={stroke("block")} strokeWidth={sw("block")} />
        <rect x="116" y="132" width="88" height="86" fill={C.dark} stroke={C.line} strokeWidth="1" />
        {/* piston + rod */}
        <line x1="160" y1="186" x2="160" y2="255" stroke={C.line} strokeWidth="6" strokeLinecap="round" />
        <rect x="122" y="152" width="76" height="34" rx="5" fill={C.panel2} stroke={stroke("piston")} strokeWidth={sw("piston")} />
        <line x1="122" y1="162" x2="198" y2="162" stroke={C.line} strokeWidth="1" />
        <line x1="122" y1="170" x2="198" y2="170" stroke={C.line} strokeWidth="1" />
        {/* cylinder head */}
        <rect x="88" y="48" width="144" height="72" rx="8" fill={C.panel} stroke={stroke("head")} strokeWidth={sw("head")} />
        <path d="M122 120 Q160 96 198 120" fill={C.dark} stroke={C.line} strokeWidth="1" />
        {/* valves */}
        <line x1="142" y1="86" x2="142" y2="116" stroke={C.line} strokeWidth="3" />
        <line x1="178" y1="86" x2="178" y2="116" stroke={C.line} strokeWidth="3" />
        {/* cam */}
        <circle cx="160" cy="68" r="13" fill={C.dark} stroke={stroke("cam")} strokeWidth={sw("cam")} />
        <path d="M160 55 L168 70 L152 70 Z" fill={on("cam") ? C.amber : C.line} />
        {/* spark plug */}
        <line x1="160" y1="48" x2="160" y2="28" stroke={C.line} strokeWidth="5" strokeLinecap="round" />
        {/* fasteners (step C) */}
        {showBolts && (
          <g fill={C.amber}>
            <circle cx="100" cy="60" r="5" />
            <circle cx="220" cy="60" r="5" />
            <circle cx="100" cy="212" r="5" />
            <circle cx="220" cy="212" r="5" />
          </g>
        )}
        {label(76, "Cylinder head", "head")}
        {label(68, "Camshaft", "cam")}
        {label(170, "Piston", "piston")}
        {label(200, "Cylinder block", "block")}
        {label(255, "Crankcase", "case")}
      </svg>
      <p className="km mt-2 text-sm text-slate-300">
        ក្បាលស៊ីឡាំង (Cylinder head) · ក្បាលកាម (Camshaft) · ពីស្តុង (Piston) · ស៊ីឡាំង (Cylinder block)
      </p>
      <p className="mt-1 text-xs text-slate-400">
        Amber = parts in focus for this step{showBolts ? "; amber dots = fasteners to torque (values in the table below)" : ""}.
        Illustration only — it carries no measurements.
      </p>
    </Card>
  );
}

/* ───────────── Wiring: Battery → Fuse → Relay/ECU → Injector/Coil ───────────── */

function Node({
  x, y, w, h, title, sub, dashed = false, accent = false,
}: { x: number; y: number; w: number; h: number; title: string; sub?: string; dashed?: boolean; accent?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={C.panel} stroke={accent ? C.amber : C.line} strokeWidth="2" strokeDasharray={dashed ? "5 4" : undefined} />
      <text x={x + w / 2} y={y + (sub ? h / 2 - 2 : h / 2 + 4)} textAnchor="middle" fill={C.text} fontSize="12" fontWeight="700">{title}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fill={C.muted} fontSize="10">{sub}</text>}
    </g>
  );
}

export function WiringFlowCard({ variant }: { variant: HarnessVariant }) {
  const mod = variant === "modified";
  const arrow = "url(#lmoto-arrow)";
  return (
    <Card
      title="Flow map"
      subtitle={`Power & signal path · ${mod ? "modified" : "stock"} harness · DRAFT / UNVERIFIED schematic`}
    >
      <svg viewBox="0 0 360 400" className="mx-auto w-full max-w-md" role="img" aria-label="Flow from battery through fuse and relay or ECU to injector and ignition coil">
        <title>Wiring flow map</title>
        <defs>
          <marker id="lmoto-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.muted} />
          </marker>
        </defs>

        <Node x={120} y={8} w={120} h={42} title="Battery" sub="+12 V" accent />
        <line x1="180" y1="50" x2="180" y2="88" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
        <Node x={120} y={90} w={120} h={42} title="Fuse" sub={mod ? "main + added circuits" : "main fuse"} />
        <line x1="180" y1="132" x2="180" y2="168" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
        <text x="190" y="155" fill={C.muted} fontSize="10">fused +12 V</text>

        <Node x={90} y={170} w={180} h={52} title="Relay / ECU" sub="main relay · engine control" accent />

        {/* sensors in */}
        <Node x={6} y={176} w={76} h={40} title="Sensors" sub="TPS · CKP" />
        <line x1="82" y1="196" x2="88" y2="196" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
        {/* ground */}
        <Node x={278} y={176} w={76} h={40} title="Ground" sub="chassis" />
        <line x1="272" y1="196" x2="278" y2="196" stroke={C.muted} strokeWidth="2" strokeDasharray="4 3" />

        {mod ? (
          <>
            {/* injector path via optional controller */}
            <line x1="130" y1="222" x2="130" y2="248" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
            <Node x={50} y={250} w={160} h={36} title="Fuel controller tap" sub="optional · dashed" dashed />
            <line x1="130" y1="286" x2="130" y2="326" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
            <text x="138" y="312" fill={C.muted} fontSize="10">injector signal</text>
          </>
        ) : (
          <>
            <line x1="130" y1="222" x2="130" y2="326" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
            <text x="138" y="280" fill={C.muted} fontSize="10">injector drive</text>
          </>
        )}
        <Node x={70} y={328} w={120} h={42} title="Injector" accent />

        <line x1="230" y1="222" x2="230" y2="326" stroke={C.muted} strokeWidth="2" markerEnd={arrow} />
        <text x="238" y="280" fill={C.muted} fontSize="10">coil drive</text>
        <Node x={200} y={328} w={120} h={42} title="Ignition coil" accent />

        <text x="180" y="392" textAnchor="middle" fill={C.muted} fontSize="10">Not a wiring diagram — circuits & pins: see tables</text>
      </svg>
      <p className="mt-1 text-xs text-slate-400">
        Gauge, length and pin numbers are in the tables and stay TBD until copied from the wiring diagram.
      </p>
    </Card>
  );
}
