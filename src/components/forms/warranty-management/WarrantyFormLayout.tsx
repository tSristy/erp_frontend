"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Save, Undo2, type LucideIcon } from "lucide-react";

export type WarrantyManageMode = "create" | "edit" | "view";

export const warrantyInputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

export const warrantyFieldGridClassName = "grid grid-cols-1 gap-6 md:grid-cols-2";

export function formatWarrantyCurrency(value: number | string | null | undefined) {
  return `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatWarrantyStatus(value?: string | null) {
  return (value || "—").replaceAll("_", " ");
}

export function WarrantyStatusBadge({ status }: { status?: string | null }) {
  const s = status || "UNKNOWN";
  const classes = [
    "ACTIVE",
    "APPROVED",
    "SETTLED",
    "CLOSED",
    "WITHIN_STANDARD_WARRANTY",
    "RETURNED_TO_QUARANTINE",
  ].includes(s)
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200/60"
    : [
        "SUBMITTED",
        "UNDER_INSPECTION",
        "IN_CLAIM",
        "IN_REPAIR",
        "ADVANCE_REPLACED",
        "WITHIN_BUFFER_PERIOD",
        "PENDING_RETURN",
        "PENDING_IN_QUARANTINE",
      ].includes(s)
      ? "bg-amber-50 text-amber-700 ring-amber-200/60"
      : ["REJECTED", "EXPIRED", "VOIDED", "OUT_OF_WARRANTY", "OVERDUE"].includes(s)
        ? "bg-rose-50 text-rose-700 ring-rose-200/60"
        : "bg-slate-100 text-slate-600 ring-slate-200/60";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ring-1 ring-inset ${classes}`}
    >
      {formatWarrantyStatus(s)}
    </span>
  );
}

export function WarrantyLoading({ label = "Loading record..." }: { label?: string }) {
  return (
    <div role="status" className="py-5">
      <div className="h-1 w-full overflow-hidden bg-gray-200">
        <div className="h-full animate-linear-loading bg-blue-100" />
      </div>
      <div className="animate-pulse py-20 text-center text-sm text-slate-400">
        {label}
      </div>
    </div>
  );
}

export function WarrantyFormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 lg:p-8">
      <div className="mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-sm font-bold uppercase tracking-tight text-slate-800">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

export function WarrantyField({
  label,
  htmlFor,
  required,
  hint,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 block text-xs font-bold text-slate-600">
        {label}
        {required && (
          <span className="ml-1 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && <p className="mt-2 text-xs leading-relaxed text-slate-400">{hint}</p>}
    </div>
  );
}

export function WarrantySummary({
  title,
  rows,
  children,
}: {
  title: string;
  rows?: { label: string; value: React.ReactNode }[];
  children?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
      <h2 className="mb-5 text-sm font-bold uppercase tracking-tight text-slate-800">
        {title}
      </h2>
      {rows && (
        <dl className="space-y-4">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-4 text-xs"
            >
              <dt className="text-slate-500">{row.label}</dt>
              <dd className="break-words text-right font-semibold text-slate-900">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

type WarrantyFormLayoutProps = {
  title: string;
  subtitle?: string;
  backHref: string;
  mode?: WarrantyManageMode;
  icon?: LucideIcon;
  loading?: boolean;
  loadingLabel?: string;
  saving?: boolean;
  submitDisabled?: boolean;
  submitLabel?: string;
  savingLabel?: string;
  errorMessage?: string;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void | Promise<void>;
  children: React.ReactNode;
  aside?: React.ReactNode;
  actions?: React.ReactNode;
};

export default function WarrantyFormLayout({
  title,
  subtitle = "Generic Warranty Management & Financial Control",
  backHref,
  mode = "create",
  icon: Icon = ShieldCheck,
  loading = false,
  loadingLabel,
  saving = false,
  submitDisabled = false,
  submitLabel,
  savingLabel = "Saving...",
  errorMessage,
  onSubmit,
  children,
  aside,
  actions,
}: WarrantyFormLayoutProps) {
  const router = useRouter();
  const isView = mode === "view";
  const disabled = loading || saving || submitDisabled;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!isView && !disabled && onSubmit) void onSubmit(event);
      }}
      className="min-h-screen bg-slate-50 px-6 pb-28 font-sans lg:px-10"
    >
      <div className="sticky top-0 z-10 mx-auto flex flex-wrap items-center justify-between gap-4 bg-slate-50 py-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-accent-blue">
            <Icon size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-500">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(backHref)}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:cursor-pointer hover:bg-white disabled:opacity-50"
          >
            <Undo2 size={16} />
            {isView ? "Back" : "Discard"}
          </button>
          {actions}
          {!isView && onSubmit && (
            <button
              type="submit"
              disabled={disabled}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:cursor-pointer hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} />
              {saving
                ? savingLabel
                : submitLabel || (mode === "edit" ? "Update now" : "Save now")}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
        >
          {errorMessage}
        </div>
      )}

      {loading ? (
        <WarrantyLoading label={loadingLabel} />
      ) : (
        <div
          className={`mx-auto grid grid-cols-1 gap-6 ${aside ? "lg:grid-cols-12" : ""}`}
        >
          <fieldset
            disabled={isView || saving}
            className={`min-w-0 space-y-6 ${aside ? "lg:col-span-8" : ""}`}
          >
            {children}
          </fieldset>
          {aside && <aside className="min-w-0 space-y-6 lg:col-span-4">{aside}</aside>}
        </div>
      )}
    </form>
  );
}
