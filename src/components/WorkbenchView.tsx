import { Suspense, lazy, useRef, useState } from "react";
import { MODE_STANDARD, type BuildConfig, type EngineDef, type StepId, type VerificationSummary } from "../types/build";
import { stepsFor } from "../utils/selectors";
import { EngineLayoutCard } from "./Diagrams";

const Engine3D = lazy(() => import("./Engine3D"));
import { Card, Chip, MeasuredValue, StatusBadge, TableWrap, VerificationBanner, td, th } from "./ui";

interface Props {
  config: BuildConfig;
  engine: EngineDef;
  summary: VerificationSummary;
}

/** Reserved container for the future 3D viewer (.glb). */
export const GLB_CANVAS_ID = "lmoto-glb-canvas";

export default function WorkbenchView({ config, engine, summary }: Props) {
  const steps = stepsFor(config.mode);
  const standard = MODE_STANDARD[config.mode];
  const [stepId, setStepId] = useState<StepId>("A");
  const step = steps.find((s) => s.id === stepId) ?? steps[0];

  const torque = engine.torque.filter((t) => t.standard === step.standard && step.torqueKeys.includes(t.key));
  const lube = engine.lube.filter((l) => l.standard === step.standard && step.lubeKeys.includes(l.key));

  return (
    <div className="space-y-4">
      <VerificationBanner summary={summary} compact />

      <p className="text-sm text-slate-400">
        {engine.makerEn} {engine.modelEn} ·{" "}
        {config.mode === "stock" ? "Stock" : `Custom / Race ${config.targetCc ?? "?"} cc`} ·{" "}
        <span className="font-mono text-xs">{standard}</span>
      </p>

      <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Steps">
        {steps.map((s) => (
          <Chip key={s.id} active={s.id === stepId} onClick={() => setStepId(s.id)}>
            Step {s.id}
            <span className="block text-xs font-normal opacity-80">{s.titleEn}</span>
          </Chip>
        ))}
      </div>

      <EngineLayoutCard step={step.id} config={config} />

      <Card
        title={
          <>
            Step {step.id} · <span className="km">{step.titleKm}</span>
          </>
        }
        subtitle={step.titleEn}
        right={<StatusBadge meta={step.source} compact />}
      >
        <ol className="space-y-3">
          {step.actionsKm.map((a, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-bold text-slate-900">
                {i + 1}
              </span>
              <span className="km text-lg">{a}</span>
            </li>
          ))}
        </ol>

        {/* Do & Why */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-600">
          <div className="border-b border-slate-600 bg-emerald-500/10 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">Do · ធ្វើ</p>
            <p className="km text-lg">{step.doKm}</p>
          </div>
          <div className="bg-amber-500/10 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-300">Why · ហេតុអ្វី</p>
            <p className="km text-lg">{step.whyKm}</p>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-400">Tools: {step.toolsEn.join(" · ")}</p>
      </Card>

      <Card title="Torque & Tool — slow-mo" subtitle="តម្លៃកម្លាំងរឹត (Torque, Nm) និងវីដេអូយឺត (Slow-motion)">
        <SlowMoPanel />
        {torque.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No fasteners listed for this step.</p>
        ) : (
          <>
            <p className="km mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-sm text-amber-100">
              បើតារាងបង្ហាញ «—» មានន័យថាមិនទាន់មានតម្លៃ (DRAFT / UNVERIFIED)។ សូមចម្លងពី{" "}
              {standard === "gp_race" ? "សន្លឹកម៉ាកផលិត (Kit maker sheet)" : "Factory manual"} សិន។
            </p>
            <TableWrap>
              <table className="mt-2 w-full min-w-[640px]">
                <thead>
                  <tr>
                    <th className={th}>Fastener</th>
                    <th className={th}>Torque</th>
                    <th className={th}>Bolt length</th>
                    <th className={th}>Tool / sequence</th>
                  </tr>
                </thead>
                <tbody>
                  {torque.map((t) => (
                    <tr key={t.key}>
                      <td className={td}>
                        {t.fastenerEn}
                        <span className="km block text-xs text-slate-400">{t.fastenerKm}</span>
                      </td>
                      <td className={td}>
                        <MeasuredValue m={t.torque} />
                      </td>
                      <td className={td}>
                        <MeasuredValue m={t.boltLength} />
                      </td>
                      <td className={td}>
                        {t.tool}
                        {t.sequenceNote && <span className="block text-xs text-slate-400">{t.sequenceNote}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </>
        )}
      </Card>

      <Card title="Oil / grease points" subtitle="ចំណុចលាបប្រេង / ខ្លាញ់">
        {lube.length === 0 ? (
          <p className="text-sm text-slate-400">No lubrication points for this step.</p>
        ) : (
          <ul className="space-y-2">
            {lube.map((l) => (
              <li key={l.key} className="rounded-xl border border-slate-600 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{l.nameEn}</p>
                  <StatusBadge meta={l} compact />
                </div>
                <p className="km text-sm text-slate-300">{l.nameKm}</p>
                <p className="mt-1 text-sm">
                  <span className="text-slate-400">Lubricant:</span> {l.lubricant}
                </p>
                <p className="text-xs text-slate-400">{l.locationNote}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="3D model" subtitle="Drag to rotate · pinch to zoom · schematic, not to scale">
        <div
          id={GLB_CANVAS_ID}
          data-glb-src={engine.glbUrl ?? ""}
          className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-600 bg-slate-900"
        >
          <Suspense
            fallback={
              <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                Loading 3D…
              </div>
            }
          >
            <Engine3D step={step.id} glbUrl={engine.glbUrl} />
          </Suspense>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Amber = parts in focus for this step{step.id === "C" ? "; amber nuts/bolts = fasteners to torque" : ""}.
          Illustration only — it carries no measurements. Set EngineDef.glbUrl to show a real .glb model instead.
        </p>
      </Card>
    </div>
  );
}

/** Slow-mo placeholder: wires playbackRate when a clip exists. */
function SlowMoPanel({ clipSrc }: { clipSrc?: string }) {
  const [rate, setRate] = useState(0.5);
  const ref = useRef<HTMLVideoElement>(null);

  const pick = (r: number) => {
    setRate(r);
    if (ref.current) ref.current.playbackRate = r;
  };

  return (
    <div>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-dashed border-slate-500 bg-slate-900">
        {clipSrc ? (
          <video ref={ref} src={clipSrc} controls playsInline className="h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="10" stroke="#64748b" strokeWidth="1.5" />
              <path d="M10 8.5v7l6-3.5-6-3.5Z" fill="#64748b" />
            </svg>
            <p className="text-sm font-semibold text-slate-300">Slow-mo clip placeholder</p>
            <p className="text-xs text-slate-500">
              Add a .webm / .mp4 to /public/media/ and pass it as clipSrc (e.g. torque in cross pattern).
            </p>
          </div>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="text-xs text-slate-400">Speed</span>
        {[0.25, 0.5, 1].map((r) => (
          <Chip key={r} active={rate === r} onClick={() => pick(r)}>
            {r}×
          </Chip>
        ))}
      </div>
    </div>
  );
}
