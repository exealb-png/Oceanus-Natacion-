import type { ComponentType, ReactNode, SVGProps } from "react";

import { cn, initialsOf } from "@/lib/format";
import {
  PAYMENT_STATUSES,
  PAYMENT_STATUS_META,
  type PaymentStatus,
} from "@/lib/types";
import { ChevronDownIcon, type IconProps } from "@/components/icons";

/* ------------------------------ clases base ------------------------------ */

export const inputClass =
  "w-full rounded-xl border border-ocean-200 bg-white px-3.5 py-2.5 text-sm text-ocean-900 shadow-sm outline-none transition placeholder:text-ocean-300 focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200 disabled:bg-ocean-50 disabled:text-ocean-400";

export const labelClass =
  "mb-1.5 block text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ocean-500";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-ocean-700 to-lagoon-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-ocean-500/25 transition hover:from-ocean-800 hover:to-lagoon-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-300 disabled:cursor-not-allowed disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-ocean-200 bg-white px-4 py-2.5 text-sm font-semibold text-ocean-700 transition hover:border-ocean-300 hover:bg-ocean-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-300 disabled:opacity-60";

export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-60";

export const btnSmall =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-ocean-200 bg-white px-3 py-1.5 text-xs font-semibold text-ocean-700 transition hover:border-ocean-300 hover:bg-ocean-50 disabled:opacity-50";

/* -------------------------------- tarjetas ------------------------------- */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-white/70 bg-white/85 p-5 shadow-[0_18px_50px_-32px_rgba(6,26,36,0.55)] backdrop-blur-sm sm:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: ComponentType<IconProps>;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      {Icon ? (
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-ocean-50 text-ocean-600">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-base font-bold text-ocean-950">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-xs text-ocean-600">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "ocean",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ComponentType<IconProps>;
  tone?: "ocean" | "emerald" | "amber" | "rose" | "lagoon";
}) {
  const tones: Record<string, string> = {
    ocean: "bg-ocean-600 shadow-ocean-500/30",
    emerald: "bg-emerald-500 shadow-emerald-500/30",
    amber: "bg-amber-500 shadow-amber-500/30",
    rose: "bg-rose-500 shadow-rose-500/30",
    lagoon: "bg-lagoon-500 shadow-lagoon-500/30",
  };

  return (
    <div className="animate-rise rounded-3xl border border-white/70 bg-white/85 p-4 shadow-[0_18px_50px_-32px_rgba(6,26,36,0.55)] backdrop-blur-sm sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ocean-500">
          {label}
        </p>
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-xl text-white shadow-lg",
            tones[tone],
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-ocean-950 sm:text-[1.7rem]">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ocean-600">{hint}</p> : null}
    </div>
  );
}

/* --------------------------------- chips --------------------------------- */

export function Chip({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusChip({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <Chip className={meta.chip}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </Chip>
  );
}

export function Avatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const tones = [
    "from-ocean-600 to-lagoon-400",
    "from-lagoon-500 to-ocean-500",
    "from-ocean-800 to-ocean-400",
    "from-lagoon-600 to-ocean-700",
    "from-coral-500 to-coral-400",
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  }
  const tone = tones[hash % tones.length];

  return (
    <span
      className={cn(
        "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white shadow-md shadow-ocean-500/20",
        tone,
        className,
      )}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

/* ------------------------------ campos inline ---------------------------- */

export function StatusSelect({
  value,
  onChange,
  disabled,
  className,
}: {
  value: PaymentStatus;
  onChange: (value: PaymentStatus) => void;
  disabled?: boolean;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[value];
  return (
    <span
      className={cn(
        "relative inline-flex items-center rounded-full ring-1 ring-inset transition",
        meta.chip,
        disabled ? "opacity-60" : "hover:ring-2",
        className,
      )}
    >
      <span className={cn("ml-2.5 h-1.5 w-1.5 rounded-full", meta.dot)} />
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as PaymentStatus)}
        aria-label="Estado del mensual"
        className="cursor-pointer appearance-none bg-transparent py-1.5 pl-1.5 pr-7 text-xs font-bold outline-none"
      >
        {PAYMENT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {PAYMENT_STATUS_META[status].label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2 h-3.5 w-3.5 opacity-70" />
    </span>
  );
}

export function DateField({
  value,
  onChange,
  disabled,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <input
      type="date"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Fecha de vencimiento"
      title="Fecha de vencimiento del mensual"
      className={cn(
        "rounded-xl border border-ocean-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ocean-800 shadow-sm outline-none transition focus:border-ocean-400 focus:ring-2 focus:ring-ocean-200 disabled:opacity-60",
        className,
      )}
    />
  );
}

export function IconButton({
  label,
  onClick,
  icon: Icon,
  tone = "neutral",
  disabled,
}: {
  label: string;
  onClick: () => void;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: "neutral" | "danger";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-xl border transition focus:outline-none focus-visible:ring-2 disabled:opacity-50",
        tone === "danger"
          ? "border-rose-100 bg-white text-rose-500 hover:border-rose-200 hover:bg-rose-50 focus-visible:ring-rose-200"
          : "border-ocean-100 bg-white text-ocean-600 hover:border-ocean-200 hover:bg-ocean-50 focus-visible:ring-ocean-200",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: ComponentType<IconProps>;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-ocean-200 bg-white/60 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ocean-50 text-ocean-500">
        <Icon className="h-6 w-6" />
      </span>
      <div>
        <p className="font-display text-base font-bold text-ocean-900">{title}</p>
        {description ? (
          <p className="mt-1 max-w-sm text-sm text-ocean-600">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
