import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import ReportView from "./components/ReportView";
const LessonView = lazy(() => import("./components/LessonView"));
import SetupView from "./components/SetupView";
import WiringView from "./components/WiringView";
import WorkbenchView from "./components/WorkbenchView";
import { BRANDS, PARTS, WORKBENCH_STEPS } from "./data/mockBuilds";
import { MODE_STANDARD, type BuildConfig } from "./types/build";
import {
  DEFAULT_CONFIG,
  applyConfigChange,
  engineOf,
  sanitizeConfig,
  selectedParts,
} from "./utils/selectors";
import { collectSourced, guardBuild, summarizeVerification } from "./utils/specGuard";
import { usePersistentState } from "./utils/usePersistentState";

type TabId = "setup" | "workbench" | "wiring" | "lesson" | "report";

const TABS: { id: TabId; en: string; km: string }[] = [
  { id: "setup", en: "Setup", km: "រៀបចំ" },
  { id: "workbench", en: "Workbench", km: "តុការងារ" },
  { id: "wiring", en: "Wiring", km: "ខ្សែភ្លើង" },
  { id: "lesson", en: "Lesson", km: "មេរៀន" },
  { id: "report", en: "Report", km: "របាយការណ៍" },
];

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return online;
}

export default function App() {
  const [tab, setTab] = useState<TabId>("setup");
  const [config, setConfig] = usePersistentState<BuildConfig>("lmoto.config.v1", DEFAULT_CONFIG, sanitizeConfig);
  const [checklist, setChecklist] = usePersistentState<Record<string, boolean>>("lmoto.checklist.v1", {});
  const online = useOnline();

  const engine = engineOf(config);
  const parts = selectedParts(config);

  const { summary, warnings } = useMemo(() => {
    const items = collectSourced(engine, MODE_STANDARD[config.mode], parts);
    return {
      summary: summarizeVerification(items),
      warnings: guardBuild(config, engine, { parts: PARTS, brands: BRANDS, steps: WORKBENCH_STEPS }),
    };
  }, [config, engine, parts]);

  const onChange = (patch: Partial<BuildConfig>) => setConfig((prev) => applyConfigChange(prev, patch));
  const toggleCheck = (key: string) => setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  const errorCount = warnings.filter((w) => w.severity === "error").length;

  const go = (id: TabId) => {
    setTab(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 print:bg-white print:text-black">
      <header className="sticky top-0 z-20 border-b border-slate-700 bg-slate-900/95 pt-[env(safe-area-inset-top)] backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold leading-tight">
              L-MOTO <span className="text-amber-400">PROJECT</span>
            </h1>
            <p className="text-xs text-slate-400">
              {engine.makerEn} {engine.modelEn} · {config.mode === "stock" ? "Stock" : `Race ${config.targetCc ?? "?"} cc`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {errorCount > 0 && (
              <span className="rounded-full bg-red-500/20 px-2 py-1 text-xs font-bold text-red-300">
                {errorCount} error{errorCount > 1 ? "s" : ""}
              </span>
            )}
            <span
              className={`rounded-full px-2 py-1 text-xs font-semibold ${
                online ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-700 text-slate-300"
              }`}
            >
              {online ? "Online" : "Offline"}
            </span>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-5xl gap-2 px-4 pb-3 md:flex" aria-label="Sections">
          {TABS.map((t) => (
            <TabButton key={t.id} active={tab === t.id} onClick={() => go(t.id)} en={t.en} km={t.km} row />
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-4 pb-28 md:pb-8 print:max-w-none print:p-0">
        {tab === "setup" && (
          <SetupView config={config} engine={engine} summary={summary} warnings={warnings} onChange={onChange} />
        )}
        {tab === "workbench" && <WorkbenchView config={config} engine={engine} summary={summary} />}
        {tab === "wiring" && (
          <WiringView engine={engine} summary={summary} checklist={checklist} onToggle={toggleCheck} />
        )}
        {tab === "lesson" && (
          <Suspense fallback={<p className="text-sm text-slate-400">Loading…</p>}>
            <LessonView />
          </Suspense>
        )}
        {tab === "report" && (
          <ReportView
            config={config}
            engine={engine}
            parts={parts}
            summary={summary}
            warnings={warnings}
            checklist={checklist}
          />
        )}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-700 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
        aria-label="Sections"
      >
        {TABS.map((t) => (
          <TabButton key={t.id} active={tab === t.id} onClick={() => go(t.id)} en={t.en} km={t.km} />
        ))}
      </nav>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  en,
  km,
  row = false,
}: {
  active: boolean;
  onClick: () => void;
  en: string;
  km: string;
  row?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={
        row
          ? `min-h-11 rounded-xl px-4 text-sm font-semibold ${active ? "bg-amber-400 text-slate-900" : "bg-slate-800 text-slate-200"}`
          : `flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? "text-amber-400" : "text-slate-400"}`
      }
    >
      <span>{en}</span>
      <span className="km text-[11px] font-normal opacity-80">{km}</span>
    </button>
  );
}
