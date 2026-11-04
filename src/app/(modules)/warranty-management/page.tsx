"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  BarChart2,
  CalendarCheck2,
  ClipboardCheck,
  Clock,
  Landmark,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  fetchWarrantyClaims,
  fetchWarrantyPolicies,
  fetchWarrantyRegistrations,
  fetchWarrantyReplacements,
  lookupSerialEntitlement,
} from "@/services/warranty-management/warranty-management-service";
import type {
  SerialEntitlementLookupResult,
  WarrantyClaimRecord,
  WarrantyPolicyRecord,
  WarrantyRegistrationRecord,
  WarrantyReplacementRecord,
} from "@/types/warranty-management/warranty-management";
import {
  WarrantyStatusBadge,
  formatWarrantyCurrency,
  formatWarrantyStatus,
} from "@/components/forms/warranty-management/WarrantyFormLayout";

export default function WarrantyManagementDashboardPage() {
  const router = useRouter();
  const [policies, setPolicies] = useState<WarrantyPolicyRecord[]>([]);
  const [registrations, setRegistrations] = useState<
    WarrantyRegistrationRecord[]
  >([]);
  const [claims, setClaims] = useState<WarrantyClaimRecord[]>([]);
  const [replacements, setReplacements] = useState<WarrantyReplacementRecord[]>(
    [],
  );
  const [loading, setLoading] = useState(true);

  const [serialQuery, setSerialQuery] = useState("");
  const [lookupResult, setLookupResult] =
    useState<SerialEntitlementLookupResult | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [p, r, c, rma] = await Promise.all([
          fetchWarrantyPolicies(),
          fetchWarrantyRegistrations(),
          fetchWarrantyClaims(),
          fetchWarrantyReplacements(),
        ]);
        if (cancelled) return;
        setPolicies(p);
        setRegistrations(r);
        setClaims(c);
        setReplacements(rma);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const activeRegistrations = registrations.filter(
      (r) => r.status === "ACTIVE" || r.status === "IN_CLAIM",
    ).length;
    const openClaims = claims.filter(
      (c) => !["SETTLED", "CLOSED", "REJECTED"].includes(c.status),
    ).length;
    const bufferPeriodClaims = claims.filter(
      (c) => c.eligibilityStatus === "WITHIN_BUFFER_PERIOD",
    ).length;
    const pendingAdvanceReturns = claims.filter(
      (c) =>
        c.isAdvanceReplacement &&
        c.defectiveReturnStatus === "PENDING_RETURN",
    ).length;
    const totalNetExpense = claims.reduce(
      (sum, c) => sum + Number(c.netWarrantyExpense || 0),
      0,
    );
    const totalSalvageRecovered = claims.reduce(
      (sum, c) => sum + Number(c.salvageRecoveryAmount || 0),
      0,
    );

    return {
      activeRegistrations,
      totalRegistrations: registrations.length,
      policiesCount: policies.length,
      openClaims,
      totalClaims: claims.length,
      bufferPeriodClaims,
      pendingAdvanceReturns,
      replacementsCount: replacements.length,
      totalNetExpense,
      totalSalvageRecovered,
    };
  }, [policies, registrations, claims, replacements]);

  const handleSerialLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialQuery.trim()) return;
    setLookupLoading(true);
    setLookupError("");
    setLookupResult(null);
    try {
      const res = await lookupSerialEntitlement(serialQuery.trim());
      if (!res.found) {
        setLookupError(
          `No registered product warranty found for "${serialQuery.trim()}".`,
        );
      } else {
        setLookupResult(res);
      }
    } catch (error) {
      setLookupError(
        error instanceof Error ? error.message : "Serial lookup failed.",
      );
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Warranty Management
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Generic product warranty tracking, Buffer Warranty Days calculation,
            Advance Replacement control, and Finance GL integration.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/warranty-management/registrations/new")}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Plus size={16} />
            Register Serial Warranty
          </button>
          <button
            type="button"
            onClick={() => router.push("/warranty-management/claims/new")}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={16} />
            New Warranty Claim
          </button>
        </div>
      </div>

      {/* Instant Serial / Registration Entitlement & Buffer Checker */}
      <div className="mb-8 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
        <form
          onSubmit={handleSerialLookup}
          className="flex flex-wrap items-end gap-4"
        >
          <div className="min-w-[280px] flex-1">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Instant Serial / Registration Entitlement & Buffer Checker
            </label>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={serialQuery}
                onChange={(e) => setSerialQuery(e.target.value)}
                placeholder="Enter Serial Number or Registration No (e.g., SN-INV-2026-8801 or SN-POS-2025-4410)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-accent-blue focus:bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={lookupLoading}
            className="rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {lookupLoading ? "Checking..." : "Check Entitlement"}
          </button>
        </form>

        {lookupError && (
          <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600">
            {lookupError}
          </div>
        )}

        {lookupResult?.found && lookupResult.registration && lookupResult.dates && (
          <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5 md:grid-cols-3 lg:grid-cols-6">
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Serial / Product
              </span>
              <span className="mt-1 block font-mono text-xs font-bold text-slate-900">
                {lookupResult.registration.serialNumber}
              </span>
              <span className="text-xs text-slate-600">
                {lookupResult.registration.productName}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Customer & Invoice
              </span>
              <span className="mt-1 block text-xs font-bold text-slate-900">
                {lookupResult.registration.customerName}
              </span>
              <span className="text-xs text-slate-500">
                {lookupResult.registration.salesInvoiceNo || "—"}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Policy & Buffer
              </span>
              <span className="mt-1 block text-xs font-bold text-slate-900">
                {lookupResult.dates.durationMonths}M +{" "}
                {lookupResult.dates.bufferDays}D Buffer
              </span>
              <span className="text-xs text-slate-500">
                Start: {lookupResult.registration.startDate}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Standard Expiry
              </span>
              <span className="mt-1 block font-mono text-xs font-bold text-accent-blue">
                {lookupResult.dates.standardExpiryDate}
              </span>
              <span className="text-[11px] text-slate-500">
                ({lookupResult.dates.daysToStandardExpiry}d vs Standard)
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Final Claim Deadline
              </span>
              <span className="mt-1 block font-mono text-xs font-bold text-emerald-700">
                {lookupResult.dates.finalClaimDeadline}
              </span>
              <span className="text-[11px] text-slate-500">
                ({lookupResult.dates.daysToFinalDeadline}d remaining)
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">
                Eligibility & Lineage
              </span>
              <div className="mt-1">
                <WarrantyStatusBadge
                  status={lookupResult.dates.eligibilityStatus}
                />
              </div>
              {lookupResult.registration.replacedBySerialNumber && (
                <span className="mt-1 block font-mono text-[11px] font-semibold text-emerald-700">
                  Replaced By: {lookupResult.registration.replacedBySerialNumber}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Warranties
            </span>
            <div className="rounded-xl bg-blue-100 p-2 text-blue-600">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-slate-900">
              {loading ? "—" : stats.activeRegistrations}
            </span>
            <p className="mt-2 text-xs font-bold text-slate-500">
              Total Registered: {stats.totalRegistrations} ({stats.policiesCount}{" "}
              Policies)
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Open Claims & Buffer Usage
            </span>
            <div className="rounded-xl bg-amber-100 p-2 text-amber-600">
              <Clock size={20} />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-slate-900">
              {loading ? "—" : stats.openClaims}
            </span>
            <p className="mt-2 text-xs font-bold text-amber-600">
              {stats.bufferPeriodClaims} Claims in Buffer Grace Period
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Advance Returns Pending
            </span>
            <div className="rounded-xl bg-rose-100 p-2 text-rose-600">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-slate-900">
              {loading ? "—" : stats.pendingAdvanceReturns}
            </span>
            <p className="mt-2 text-xs font-bold text-rose-600">
              Awaiting Defective Return into Quarantine
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Net Warranty GL Expense
            </span>
            <div className="rounded-xl bg-indigo-100 p-2 text-indigo-600">
              <Landmark size={20} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-slate-900">
              {loading ? "—" : formatWarrantyCurrency(stats.totalNetExpense)}
            </span>
            <p className="mt-2 text-xs font-bold text-emerald-600">
              Salvage Recovered:{" "}
              {formatWarrantyCurrency(stats.totalSalvageRecovered)}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Recent Warranty Claims & Financial Impact
            </h2>
            <button
              type="button"
              onClick={() => router.push("/warranty-management/claims")}
              className="text-xs font-bold uppercase tracking-wider text-accent-blue hover:underline"
            >
              View All Claims
            </button>
          </div>

          {claims.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">
              No warranty claims logged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {claims.slice(0, 6).map((claim) => (
                <div
                  key={claim.id}
                  onClick={() =>
                    router.push(`/warranty-management/claims/${claim.id}`)
                  }
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-colors hover:border-slate-200 hover:bg-slate-100/70"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-accent-blue">
                        {claim.claimNumber}
                      </span>
                      <span className="font-bold text-slate-900">
                        {claim.productName}
                      </span>
                      <WarrantyStatusBadge status={claim.status} />
                      <WarrantyStatusBadge status={claim.eligibilityStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      SN: <span className="font-mono">{claim.serialNumber}</span>{" "}
                      · {claim.customerName} ·{" "}
                      {formatWarrantyStatus(claim.resolutionType)}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-slate-900">
                      {formatWarrantyCurrency(claim.netWarrantyExpense)}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {claim.debitAccountLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
          <h2 className="mb-6 text-lg font-bold text-white">
            Warranty Operations
          </h2>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => router.push("/warranty-management/policies")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck size={17} />
                Warranty Policies & GL Setup
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/warranty-management/registrations")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <CalendarCheck2 size={17} />
                Product Warranty Registrations
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/warranty-management/claims")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <ClipboardCheck size={17} />
                Warranty Claims Workbench
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/warranty-management/replacements")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <ArrowRightLeft size={17} />
                Replacements & Advance Returns
              </span>
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() => router.push("/warranty-management/reports")}
              className="flex w-full items-center justify-between rounded-2xl bg-white/10 p-4 text-sm font-bold transition-colors hover:bg-white/20"
            >
              <span className="flex items-center gap-2.5">
                <BarChart2 size={17} />
                Warranty & Financial Reports
              </span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
