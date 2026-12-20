import { BRANDS, CATEGORY_LABEL, ENGINES, PLANNED_ENGINES } from "../data/mockBuilds";
import { MODE_STANDARD, type BrandId, type BuildConfig, type EngineDef, type GuardWarning, type VerificationSummary } from "../types/build";
import { partsForEngine, selectedParts } from "../utils/selectors";
import { EngineBadgeCard } from "./Diagrams";
import {
  Card,
  Chip,
  MeasuredValue,
  StatusBadge,
  TableWrap,
  VerificationBanner,
  WarningList,
  td,
  th,
} from "./ui";

interface Props {
  config: BuildConfig;
  engine: EngineDef;
  summary: VerificationSummary;
  warnings: GuardWarning[];
  onChange: (patch: Partial<BuildConfig>) => void;
}

export default function SetupView({ config, engine, summary, warnings, onChange }: Props) {
  const standard = MODE_STANDARD[config.mode];
  const specs = engine.specs.filter((s) => s.standard === standard);
  const parts = partsForEngine(engine.id, config.brandFilter);
  const raceMode = config.mode === "custom_race";

  const toggleBrand = (id: BrandId) =>
    onChange({
      brandFilter: config.brandFilter.includes(id)
        ? config.brandFilter.filter((b) => b !== id)
        : [...config.brandFilter, id],
    });

  const togglePart = (id: string) =>
    onChange({
      selectedPartIds: config.selectedPartIds.includes(id)
        ? config.selectedPartIds.filter((p) => p !== id)
        : [...config.selectedPartIds, id],
    });

  return (
    <div className="space-y-4">
      <VerificationBanner summary={summary} />

      <EngineBadgeCard engine={engine} config={config} parts={selectedParts(config)} summary={summary} />

      <Card title="1 · Engine" subtitle="ម៉ាស៊ីនមូលដ្ឋាន (Base engine) — v1 supports two engines">
        <div className="flex flex-wrap gap-2">
          {ENGINES.map((e) => (
            <Chip key={e.id} active={e.id === config.engineId} onClick={() => onChange({ engineId: e.id })}>
              {e.makerEn} {e.modelEn}
            </Chip>
          ))}
          {PLANNED_ENGINES.map((p) => (
            <Chip key={p.id} disabled title="Planned — types are ready, no data yet">
              {p.label} · planned
            </Chip>
          ))}
        </div>
        <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-200">
          {engine.variantNote}
        </p>
      </Card>

      <Card title="2 · Mode" subtitle="Stock and Custom/Race use separate standards — they are never mixed.">
        <div className="grid grid-cols-2 gap-2">
          <Chip active={config.mode === "stock"} onClick={() => onChange({ mode: "stock" })}>
            Stock
            <span className="km block text-xs font-normal opacity-80">ស្តុក (Stock underbone)</span>
          </Chip>
          <Chip active={raceMode} onClick={() => onChange({ mode: "custom_race" })}>
            Custom / Race
            <span className="km block text-xs font-normal opacity-80">កែរ៉េស (GP race)</span>
          </Chip>
        </div>
      </Card>

      <Card
        title="3 · Target CC"
        subtitle={raceMode ? "Choose the displacement target for this build." : "Stock mode is locked to the stock displacement."}
      >
        {raceMode ? (
          <div className="flex flex-wrap gap-2">
            {engine.ccTargets.map((c) => (
              <Chip key={c.label} active={config.targetCc === c.value} onClick={() => onChange({ targetCc: c.value })}>
                {c.label}
              </Chip>
            ))}
          </div>
        ) : (
          <MeasuredValue m={engine.stockCc} />
        )}
        {raceMode && (
          <p className="mt-2 text-xs text-slate-400">
            Targets are selectable options only (<StatusBadge meta={engine.ccTargets[0]} compact />). Confirm kit
            availability and fitment with the maker.
          </p>
        )}
      </Card>

      <Card
        title="4 · Brand filter"
        subtitle="Origin tags as supplied by the project owner. None selected = show all."
        right={
          config.brandFilter.length > 0 ? (
            <button className="min-h-11 text-sm font-semibold text-amber-300" onClick={() => onChange({ brandFilter: [] })}>
              Clear
            </button>
          ) : undefined
        }
      >
        <div className="flex flex-wrap gap-2">
          {BRANDS.map((b) => (
            <Chip key={b.id} active={config.brandFilter.includes(b.id)} onClick={() => toggleBrand(b.id)}>
              {b.name} <span className="font-normal opacity-80">[{b.country}]</span>
            </Chip>
          ))}
        </div>
      </Card>

      <Card
        title="5 · Parts (placeholders)"
        subtitle={raceMode ? "Tick the parts for this build." : "Switch to Custom / Race to select aftermarket parts."}
      >
        {parts.length === 0 ? (
          <p className="text-sm text-slate-400">No parts match the current brand filter.</p>
        ) : (
          <ul className="space-y-2">
            {parts.map((p) => {
              const brand = BRANDS.find((b) => b.id === p.brandId)!;
              const checked = config.selectedPartIds.includes(p.id);
              return (
                <li key={p.id}>
                  <label
                    className={`flex min-h-12 items-start gap-3 rounded-xl border p-3 ${
                      raceMode ? "cursor-pointer border-slate-600" : "cursor-not-allowed border-slate-800 opacity-50"
                    } ${checked ? "bg-amber-400/10" : ""}`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 accent-amber-400"
                      disabled={!raceMode}
                      checked={checked}
                      onChange={() => togglePart(p.id)}
                    />
                    <span className="flex-1 text-sm">
                      <span className="font-semibold">{p.nameEn}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{CATEGORY_LABEL[p.category]}</span>
                        <span>· {brand.name} [{brand.country}]</span>
                        <StatusBadge meta={p} compact />
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card
        title={`6 · Specs — ${raceMode ? "GP / Race targets" : "Stock underbone"}`}
        subtitle="Only entries of the active standard are shown."
      >
        <TableWrap>
          <table className="w-full min-w-[480px]">
            <thead>
              <tr>
                <th className={th}>Spec</th>
                <th className={th}>Value</th>
              </tr>
            </thead>
            <tbody>
              {specs.map((s) => (
                <tr key={s.key}>
                  <td className={td}>
                    {s.labelEn}
                    <span className="km block text-xs text-slate-400">{s.labelKm}</span>
                  </td>
                  <td className={td}>
                    <MeasuredValue m={s} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>

      <Card title="Spec guard" subtitle="Mismatch and verification checks for the current selection">
        <WarningList warnings={warnings} />
      </Card>
    </div>
  );
}
