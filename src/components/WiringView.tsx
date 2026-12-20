import { useState } from "react";
import type { EngineDef, HarnessVariant, VerificationSummary, WireSpec } from "../types/build";
import { Card, Chip, MeasuredValue, StatusBadge, TableWrap, VerificationBanner, td, th } from "./ui";

interface Props {
  engine: EngineDef;
  summary: VerificationSummary;
  /** key → checked, key format: `${engineId}:${variant}:${itemId}` */
  checklist: Record<string, boolean>;
  onToggle: (key: string) => void;
}

export const checklistKey = (engineId: string, variant: HarnessVariant, itemId: string) =>
  `${engineId}:${variant}:${itemId}`;

function gaugeDelta(mod: WireSpec, stock?: WireSpec): string {
  if (!stock || stock.gauge.value === null || mod.gauge.value === null) return "unknown";
  if (mod.gauge.value === stock.gauge.value) return "same";
  return mod.gauge.value > stock.gauge.value ? "thicker" : "THINNER ⚠";
}

export default function WiringView({ engine, summary, checklist, onToggle }: Props) {
  const [variant, setVariant] = useState<HarnessVariant>("modified");
  const harness = engine.harnesses[variant];
  const stockWires = engine.harnesses.stock.wires;
  const pins = engine.ecuPinout.filter((p) => p.harness === "both" || p.harness === variant);
  const done = harness.protection.filter((p) => checklist[checklistKey(engine.id, variant, p.id)]).length;

  return (
    <div className="space-y-4">
      <VerificationBanner summary={summary} compact />

      <div className="grid grid-cols-2 gap-2">
        <Chip active={variant === "stock"} onClick={() => setVariant("stock")}>
          Stock harness
          <span className="km block text-xs font-normal opacity-80">ខ្សែភ្លើងស្តុក</span>
        </Chip>
        <Chip active={variant === "modified"} onClick={() => setVariant("modified")}>
          Modified harness
          <span className="km block text-xs font-normal opacity-80">ខ្សែភ្លើងកែ</span>
        </Chip>
      </div>

      <Card
        title={harness.label}
        subtitle={`${engine.makerEn} ${engine.modelEn} — wire gauge (mm²) and length (mm)`}
      >
        <p className="mb-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">
          Circuit list and modified gauges are DRAFT / UNVERIFIED placeholders. Confirm against the wiring diagram and
          real current draw before cutting or crimping anything.
        </p>
        <TableWrap>
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className={th}>Circuit</th>
                <th className={th}>From → To</th>
                <th className={th}>Colour</th>
                <th className={th}>Gauge</th>
                <th className={th}>Length</th>
                {variant === "modified" && <th className={th}>vs stock</th>}
              </tr>
            </thead>
            <tbody>
              {harness.wires.map((w) => {
                const stock = stockWires.find((s) => s.id === w.id.replace("modified_", "stock_"));
                return (
                  <tr key={w.id}>
                    <td className={td}>
                      {w.circuit}
                      <div className="mt-1">
                        <StatusBadge meta={w} compact />
                      </div>
                    </td>
                    <td className={td}>
                      {w.from} → {w.to}
                    </td>
                    <td className={td}>{w.color ?? <span className="text-amber-300">TBD</span>}</td>
                    <td className={td}>
                      <MeasuredValue m={w.gauge} />
                    </td>
                    <td className={td}>
                      <MeasuredValue m={w.length} />
                    </td>
                    {variant === "modified" && <td className={td}>{gaugeDelta(w, stock)}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      </Card>

      <Card title="ECU / FI pinout" subtitle="Pins stay empty until copied from the wiring diagram — never guess a pin.">
        <TableWrap>
          <table className="w-full min-w-[640px]">
            <thead>
              <tr>
                <th className={th}>Connector</th>
                <th className={th}>Pin</th>
                <th className={th}>Signal</th>
                <th className={th}>Wire colour</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {pins.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{p.connector}</td>
                  <td className={td}>{p.pin ?? <span className="text-amber-300">TBD</span>}</td>
                  <td className={td}>{p.signal}</td>
                  <td className={td}>{p.wireColor ?? <span className="text-amber-300">TBD</span>}</td>
                  <td className={td}>
                    <StatusBadge meta={p} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>

      <Card
        title="Protection checklist"
        subtitle={`ការពារខ្សែ — ${done}/${harness.protection.length} done (${variant} harness)`}
      >
        <ul className="space-y-2">
          {harness.protection.map((p) => {
            const key = checklistKey(engine.id, variant, p.id);
            return (
              <li key={p.id}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-slate-600 p-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-6 w-6 accent-amber-400"
                    checked={Boolean(checklist[key])}
                    onChange={() => onToggle(key)}
                  />
                  <span className="flex-1">
                    <span className="font-semibold">{p.nameEn}</span>
                    <span className="km block text-sm text-slate-300">{p.nameKm}</span>
                    <span className="km block text-sm text-slate-400">{p.useKm}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
