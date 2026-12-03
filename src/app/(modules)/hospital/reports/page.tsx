"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart2, BedDouble, CreditCard, FlaskConical, Pill, RefreshCw, ShieldCheck } from "lucide-react";
import { fetchHospitalOperationalOverview } from "@/services/hospital/hospital-service";
import type { HmsOperationalOverview } from "@/types/hospital/hospital";

export default function HospitalReportsPage() {
  const [data, setData] = useState<HmsOperationalOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    setError(null);
    try {
      const ov = await fetchHospitalOperationalOverview();
      setData(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hospital operational reports.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchHospitalOperationalOverview()
      .then((ov) => {
        if (!cancelled) setData(ov);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Access denied or failed to load reports.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <BarChart2 size={22} className="text-indigo-600" />
              Scoped Hospital Operational Reports
            </h1>
            <p className="text-xs text-text-secondary">
              Hospital-role-scoped KPIs: Bed occupancy, OPD/IPD volume, diagnostics turnaround, pharmacy alerts & ERP GL reconciliation (FR-X-05)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-xs font-bold"
        >
          <RefreshCw size={14} /> Refresh Metrics
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {data && (
        <div className="space-y-6">
          {/* Top KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5">
              <div className="text-xs font-semibold text-text-secondary">Registered Patients (MPI)</div>
              <div className="text-3xl font-bold mt-2">{data.totalPatients}</div>
              <div className="text-xs text-text-secondary mt-1">
                Today&apos;s Appointments: {data.todayAppointments} (Total: {data.totalAppointments})
              </div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5">
              <div className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <BedDouble size={14} className="text-indigo-600" /> Bed Occupancy
              </div>
              <div className="text-3xl font-bold mt-2">{data.bedOccupancyPercent}%</div>
              <div className="text-xs text-text-secondary mt-1">
                Occupied {data.occupiedBeds} / {data.totalBeds} ({data.availableBeds} Available · {data.cleaningBeds} Cleaning)
              </div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5">
              <div className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <FlaskConical size={14} className="text-cyan-600" /> Diagnostics Pipeline
              </div>
              <div className="text-3xl font-bold mt-2">{data.labReleasedCount + data.radiologyReleasedCount}</div>
              <div className="text-xs text-text-secondary mt-1">
                Released · Pending Lab: {data.labPendingCount} · Pending Rad: {data.radiologyPendingCount}
              </div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5">
              <div className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <CreditCard size={14} className="text-emerald-600" /> ERP Finance Sync
              </div>
              <div className="text-3xl font-bold mt-2">
                {data.billingReconciliation.reconciled ? "100%" : "Pending"}
              </div>
              <div className="text-xs text-text-secondary mt-1">
                Net Cash: {data.billingReconciliation.netCollectedAmount} · Variance: {data.billingReconciliation.cashVariance}
              </div>
            </div>
          </div>

          {/* Pharmacy & Billing Detailed Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Pill size={17} className="text-rose-600" /> Pharmacy ERP Stock & Expiry Health
              </h2>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                  <div className="text-2xl font-bold text-red-800">{data.pharmacyAlerts.expiredCount}</div>
                  <div className="text-[11px] font-semibold text-red-700">Expired (Blocked)</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <div className="text-2xl font-bold text-amber-800">{data.pharmacyAlerts.nearExpiryCount}</div>
                  <div className="text-[11px] font-semibold text-amber-700">Near-Expiry</div>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
                  <div className="text-2xl font-bold text-orange-800">{data.pharmacyAlerts.lowStockCount}</div>
                  <div className="text-[11px] font-semibold text-orange-700">Low Stock</div>
                </div>
              </div>
            </div>

            <div className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base flex items-center gap-2">
                <ShieldCheck size={17} className="text-emerald-600" /> Hospital Billing & GL Reconciliation
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-bg-surface border border-border-dim rounded-xl p-3">
                  <div className="text-text-secondary">Total Billed ({data.billingReconciliation.totalBillsCount} bills)</div>
                  <div className="text-lg font-bold mt-1">{data.billingReconciliation.totalBilledAmount}</div>
                </div>
                <div className="bg-bg-surface border border-border-dim rounded-xl p-3">
                  <div className="text-text-secondary">ERP Synced Revenue</div>
                  <div className="text-lg font-bold mt-1">{data.billingReconciliation.erpSyncedBilledAmount}</div>
                </div>
                <div className="bg-bg-surface border border-border-dim rounded-xl p-3">
                  <div className="text-text-secondary">Collected / Refunded</div>
                  <div className="text-lg font-bold mt-1">
                    {data.billingReconciliation.totalCollectedAmount} / {data.billingReconciliation.totalRefundedAmount}
                  </div>
                </div>
                <div className="bg-bg-surface border border-border-dim rounded-xl p-3">
                  <div className="text-text-secondary">Unsynced Queue</div>
                  <div className="text-lg font-bold mt-1">
                    {data.billingReconciliation.unsyncedBillCount + data.billingReconciliation.unsyncedPaymentCount}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
