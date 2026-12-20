import type { ReactNode } from "react";
import type {
  GuardWarning,
  Measured,
  SourceMeta,
  SourceType,
  VerificationSummary,
} from "../types/build";

export const SOURCE_LABEL: Record<SourceType, string> = {
  factory_manual: "Factory manual",
  brand_catalog: "Brand catalog",
  verified_note: "Verified note",
};

export function StatusBadge({ meta, compact = false }: { meta: SourceMeta; compact?: boolean }) {
  const verified = meta.verificationStatus === "verified";
  return (
    <span
      title={meta.note ?? meta.sourceRef ?? ""}
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-tight ring-1 print:bg-white print:text-black print:ring-black ${
        verified
          ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40"
          : "bg-amber-500/15 text-amber-300 ring-amber-500/40"
      }`}
    >
      <span aria-hidden>{verified ? "✔" : "⚠"}</span>
      {verified ? "VERIFIED" : "DRAFT / UNVERIFIED"}
      {!compact && <span className="font-normal opacity-80">· {SOURCE_LABEL[meta.sourceType]}</span>}
    </span>
  );
}

export function MeasuredValue({ m }: { m: Measured<number | string> }) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={m.value === null ? "font-semibold text-amber-300 print:text-black" : "font-semibold tabular-nums"}>
        {m.value === null ? `— ${m.unit} (TBD)` : `${m.value} ${m.unit}`}
      </span>
      <StatusBadge meta={m} compact />
    </div>
  );
}

export function Card({
  title,
  subtitle,
  right,
  children,
  className = "",
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-700 bg-slate-800/70 p-4 print:break-inside-avoid print:border-black print:bg-white print:text-black ${className}`}
    >
      {(title || right) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-bold text-slate-50 print:text-black">{title}</h2>}
            {subtitle && <p className="text-sm text-slate-400 print:text-black">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Chip({
  active,
  disabled,
  onClick,
  children,
  title,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-xl border px-4 py-2 text-left text-sm font-semibold transition ${
        disabled
          ? "cursor-not-allowed border-slate-700 bg-slate-800/40 text-slate-500"
          : active
            ? "border-amber-400 bg-amber-400 text-slate-900"
            : "border-slate-600 bg-slate-800 text-slate-100 active:bg-slate-700"
      }`}
    >
      {children}
    </button>
  );
}

export function VerificationBanner({
  summary,
  compact = false,
}: {
  summary: VerificationSummary;
  compact?: boolean;
}) {
  const hasDraft = summary.draft > 0;
  return (
    <div
      role="status"
      className={`rounded-2xl border p-3 print:border-black print:bg-white print:text-black ${
        hasDraft
          ? "border-amber-500/60 bg-amber-500/10 text-amber-100"
          : "border-emerald-500/60 bg-emerald-500/10 text-emerald-100"
      }`}
    >
      <p className="text-sm font-bold">
        {hasDraft ? "⚠ DRAFT / UNVERIFIED DATA IN THIS BUILD" : "✔ All entries in this build are verified"}
      </p>
      {!compact && hasDraft && (
        <>
          <p className="mt-1 text-sm">
            {summary.draft} of {summary.total} entries are unverified, and {summary.empty} values are still empty.
            Do not use them for torque, wiring or fitment decisions until checked against the factory manual or kit maker sheet.
          </p>
          <p className="km mt-1 text-sm">
            ទិន្នន័យមួយចំនួនមិនទាន់បានផ្ទៀងផ្ទាត់ (DRAFT / UNVERIFIED)។ សូមពិនិត្យជាមួយ Factory manual មុនប្រើ។
          </p>
        </>
      )}
      {compact && hasDraft && (
        <p className="text-xs">
          {summary.draft}/{summary.total} unverified · {summary.empty} empty
        </p>
      )}
    </div>
  );
}

const SEV_STYLE = {
  error: "border-red-500/60 bg-red-500/10 text-red-100",
  warn: "border-amber-500/60 bg-amber-500/10 text-amber-100",
  info: "border-sky-500/50 bg-sky-500/10 text-sky-100",
} as const;
const SEV_ICON = { error: "⛔", warn: "⚠", info: "ℹ" } as const;

export function WarningList({ warnings }: { warnings: GuardWarning[] }) {
  if (warnings.length === 0) {
    return <p className="text-sm text-emerald-300">No guard warnings.</p>;
  }
  return (
    <ul className="space-y-2">
      {warnings.map((w, i) => (
        <li
          key={`${w.code}-${i}`}
          className={`rounded-xl border px-3 py-2 text-sm print:border-black print:bg-white print:text-black ${SEV_STYLE[w.severity]}`}
        >
          <span aria-hidden className="mr-1">{SEV_ICON[w.severity]}</span>
          <span className="font-mono text-[11px] opacity-70">{w.code}</span>
          <div>{w.message}</div>
        </li>
      ))}
    </ul>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="-mx-1 overflow-x-auto px-1">{children}</div>;
}

export const th = "whitespace-nowrap border-b border-slate-600 px-2 py-2 text-left text-xs font-bold uppercase tracking-wide text-slate-400 print:border-black print:text-black";
export const td = "border-b border-slate-700/70 px-2 py-2 align-top text-sm print:border-black";
