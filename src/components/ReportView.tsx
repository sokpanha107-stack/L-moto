import { BRANDS, CATEGORY_LABEL } from "../data/mockBuilds";
import { MODE_STANDARD, type BuildConfig, type EngineDef, type GuardWarning, type Part, type VerificationSummary } from "../types/build";
import { checklistKey } from "./WiringView";
import { Card, MeasuredValue, StatusBadge, TableWrap, VerificationBanner, WarningList, td, th } from "./ui";

interface Props {
  config: BuildConfig;
  engine: EngineDef;
  parts: Part[];
  summary: VerificationSummary;
  warnings: GuardWarning[];
  checklist: Record<string, boolean>;
}

export default function ReportView({ config, engine, parts, summary, warnings, checklist }: Props) {
  const standard = MODE_STANDARD[config.mode];
  const specs = engine.specs.filter((s) => s.standard === standard);
  const torque = engine.torque.filter((t) => t.standard === standard);
  const lube = engine.lube.filter((l) => l.standard === standard);
  const today = new Date().toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });

  const exportJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      app: "L-Moto Project — Phase 1",
      disclaimer: "Contains DRAFT / UNVERIFIED data unless an entry says verified.",
      config,
      standard,
      verification: summary,
      guardWarnings: warnings,
      engine: { id: engine.id, specs, torque, lube, parts, harnesses: engine.harnesses, ecuPinout: engine.ecuPinout },
      checklist,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `L-Moto-Build-Report-${engine.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <button
          onClick={() => window.print()}
          className="min-h-12 rounded-xl bg-amber-400 px-5 font-bold text-slate-900 active:bg-amber-300"
        >
          Print / Save PDF
        </button>
        <button
          onClick={exportJson}
          className="min-h-12 rounded-xl border border-slate-500 px-5 font-semibold active:bg-slate-700"
        >
          Export JSON
        </button>
      </div>

      <article className="space-y-4 rounded-2xl print:space-y-3">
        <header className="border-b-2 border-amber-400 pb-3 print:border-black">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-300 print:text-black">L-Moto Project</p>
          <h1 className="text-2xl font-bold">Build Report</h1>
          <p className="text-sm text-slate-400 print:text-black">
            {engine.makerEn} {engine.modelEn} · {config.mode === "stock" ? "Stock" : "Custom / Race"} ·{" "}
            {config.targetCc ?? "?"} cc · {today}
          </p>
          <p className="font-mono text-xs text-slate-500 print:text-black">standard: {standard}</p>
        </header>

        <VerificationBanner summary={summary} />

        <Card title="Guard warnings">
          <WarningList warnings={warnings} />
        </Card>

        {config.mode === "custom_race" && (
          <Card title="Selected parts">
            {parts.length === 0 ? (
              <p className="text-sm text-slate-400 print:text-black">No parts selected.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {parts.map((p) => {
                  const b = BRANDS.find((x) => x.id === p.brandId)!;
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {p.nameEn} <span className="text-slate-400 print:text-black">· {CATEGORY_LABEL[p.category]} · {b.name} [{b.country}]</span>
                      </span>
                      <StatusBadge meta={p} compact />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        <Card title="Specs">
          <TableWrap>
            <table className="w-full min-w-[420px]">
              <tbody>
                {specs.map((s) => (
                  <tr key={s.key}>
                    <td className={td}>{s.labelEn}</td>
                    <td className={td}><MeasuredValue m={s} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>

        <Card title="Torque & bolt lengths">
          <TableWrap>
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className={th}>Fastener</th>
                  <th className={th}>Torque</th>
                  <th className={th}>Bolt length</th>
                  <th className={th}>Tool</th>
                </tr>
              </thead>
              <tbody>
                {torque.map((t) => (
                  <tr key={t.key}>
                    <td className={td}>{t.fastenerEn}</td>
                    <td className={td}><MeasuredValue m={t.torque} /></td>
                    <td className={td}><MeasuredValue m={t.boltLength} /></td>
                    <td className={td}>{t.tool}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>

        <Card title="Oil / grease points">
          <ul className="space-y-1 text-sm">
            {lube.map((l) => (
              <li key={l.key} className="flex flex-wrap items-center justify-between gap-2">
                <span>{l.nameEn} — {l.lubricant}</span>
                <StatusBadge meta={l} compact />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Wiring">
          <TableWrap>
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className={th}>Circuit</th>
                  <th className={th}>Stock gauge</th>
                  <th className={th}>Modified gauge</th>
                </tr>
              </thead>
              <tbody>
                {engine.harnesses.modified.wires.map((w) => {
                  const s = engine.harnesses.stock.wires.find((x) => x.id === w.id.replace("modified_", "stock_"));
                  return (
                    <tr key={w.id}>
                      <td className={td}>{w.circuit}</td>
                      <td className={td}>{s ? <MeasuredValue m={s.gauge} /> : "—"}</td>
                      <td className={td}><MeasuredValue m={w.gauge} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
          <h3 className="mt-3 text-sm font-bold">Protection checklist</h3>
          {(["stock", "modified"] as const).map((v) => (
            <p key={v} className="text-sm">
              <span className="font-semibold capitalize">{v}:</span>{" "}
              {engine.harnesses[v].protection
                .map((p) => `${checklist[checklistKey(engine.id, v, p.id)] ? "☑" : "☐"} ${p.nameEn}`)
                .join("  ·  ")}
            </p>
          ))}
        </Card>

        <footer className="border-t border-slate-600 pt-3 text-xs text-slate-400 print:border-black print:text-black">
          Generated by L-Moto Project (Phase 1). Entries marked DRAFT / UNVERIFIED are placeholders and must not be used
          as service data. Always follow the factory manual and the kit maker's instructions.
        </footer>
      </article>
    </div>
  );
}
