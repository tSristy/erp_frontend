"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Globe,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  confirmGatewayPayment,
  createFeeCharge,
  createFeeStructure,
  createWaiver,
  decideWaiver,
  fetchFeeCharges,
  fetchFeePayments,
  fetchFeeStructures,
  fetchFinanceReconciliation,
  fetchWaivers,
  initiateGatewayPayment,
  recordCounterPayment,
} from "@/services/education/operations-service";
import { fetchPrograms } from "@/services/education/academic-structure-service";
import { fetchStudents } from "@/services/education/students-service";
import { fetchAccounts } from "@/services/finance/account-service";
import type {
  FeePaymentRecord,
  FeeStructureRecord,
  FinanceReconciliationReport,
  ScholarshipWaiverRecord,
  StudentFeeChargeRecord,
} from "@/types/education/operations";
import type { AcademicProgramRecord } from "@/types/education/academic-structure";
import type { StudentRecord } from "@/types/education/students";

type TabKey = "charges" | "structures" | "waivers" | "payments";

interface AccountOption {
  id: number;
  label: string;
}

export default function EducationFeesPage() {
  const { labels, features } = useEducationProfile();
  const [activeTab, setActiveTab] = useState<TabKey>("charges");
  const [structures, setStructures] = useState<FeeStructureRecord[]>([]);
  const [waivers, setWaivers] = useState<ScholarshipWaiverRecord[]>([]);
  const [charges, setCharges] = useState<StudentFeeChargeRecord[]>([]);
  const [payments, setPayments] = useState<FeePaymentRecord[]>([]);
  const [recon, setRecon] = useState<FinanceReconciliationReport | null>(null);
  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fee Structure form
  const [fsCode, setFsCode] = useState("");
  const [fsName, setFsName] = useState("");
  const [fsProgramId, setFsProgramId] = useState("");
  const [fsCycle, setFsCycle] = useState("ANNUAL");
  const [fsAmount, setFsAmount] = useState(50000);
  const [fsRevAcc, setFsRevAcc] = useState("");
  const [fsArAcc, setFsArAcc] = useState("");
  const [fsCashAcc, setFsCashAcc] = useState("");

  // Charge form
  const [chgStudentId, setChgStudentId] = useState("");
  const [chgStructureId, setChgStructureId] = useState("");
  const [chgDueDate, setChgDueDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Waiver form
  const [wStudentId, setWStudentId] = useState("");
  const [wStructureId, setWStructureId] = useState("");
  const [wType, setWType] = useState("MERIT");
  const [wPercent, setWPercent] = useState(25);
  const [wReason, setWReason] = useState("");

  // Payment modal state
  const [payCharge, setPayCharge] = useState<StudentFeeChargeRecord | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payChannel, setPayChannel] = useState("CASH_COUNTER");

  const loadAll = useCallback(async () => {
    try {
      const [fs, w, c, p, rec, prg, st, accRes] = await Promise.allSettled([
        fetchFeeStructures(),
        fetchWaivers(),
        fetchFeeCharges(),
        fetchFeePayments(),
        fetchFinanceReconciliation(),
        fetchPrograms(),
        fetchStudents(false),
        fetchAccounts({ page: 1, limit: 300 }),
      ]);
      if (fs.status === "fulfilled") setStructures(fs.value);
      if (w.status === "fulfilled") setWaivers(w.value);
      if (c.status === "fulfilled") setCharges(c.value);
      if (p.status === "fulfilled") setPayments(p.value);
      if (rec.status === "fulfilled") setRecon(rec.value);
      if (prg.status === "fulfilled") setPrograms(prg.value);
      if (st.status === "fulfilled") setStudents(st.value);
      if (accRes.status === "fulfilled" && Array.isArray(accRes.value.data)) {
        setAccounts(
          accRes.value.data.map((a: Record<string, unknown>) => ({
            id: Number(a.id),
            label: `${String(a.code ?? "")} · ${String(a.name ?? "")}`,
          }))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load fee data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetchFeeStructures(),
      fetchWaivers(),
      fetchFeeCharges(),
      fetchFeePayments(),
      fetchFinanceReconciliation(),
      fetchPrograms(),
      fetchStudents(false),
      fetchAccounts({ page: 1, limit: 300 }),
    ]).then(([fs, w, c, p, rec, prg, st, accRes]) => {
      if (cancelled) return;
      if (fs.status === "fulfilled") setStructures(fs.value);
      if (w.status === "fulfilled") setWaivers(w.value);
      if (c.status === "fulfilled") setCharges(c.value);
      if (p.status === "fulfilled") setPayments(p.value);
      if (rec.status === "fulfilled") setRecon(rec.value);
      if (prg.status === "fulfilled") setPrograms(prg.value);
      if (st.status === "fulfilled") setStudents(st.value);
      if (accRes.status === "fulfilled" && Array.isArray(accRes.value.data)) {
        setAccounts(
          accRes.value.data.map((a: Record<string, unknown>) => ({
            id: Number(a.id),
            label: `${String(a.code ?? "")} · ${String(a.name ?? "")}`,
          }))
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const studentMap = new Map(students.map((s) => [s.id, `${s.studentCode} · ${s.fullName}`]));
  const structureMap = new Map(structures.map((f) => [f.id, `${f.code} · ${f.name}`]));

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createFeeStructure({
        code: fsCode.trim(),
        name: fsName.trim(),
        programId: fsProgramId ? Number(fsProgramId) : null,
        billingCycle: fsCycle,
        amount: Number(fsAmount) || 0,
        erpRevenueAccountId: fsRevAcc ? Number(fsRevAcc) : null,
        erpReceivableAccountId: fsArAcc ? Number(fsArAcc) : null,
        erpCashAccountId: fsCashAcc ? Number(fsCashAcc) : null,
        active: true,
      });
      setFsCode("");
      setFsName("");
      setNotice("GL-mapped fee structure saved.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save fee structure.");
    }
  };

  const handleCreateCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createFeeCharge({
        studentId: Number(chgStudentId),
        feeStructureId: Number(chgStructureId),
        dueDate: chgDueDate,
      });
      setNotice(
        created.erpSyncStatus === "SYNCED"
          ? `Charge ${created.chargeNo} issued & posted to ERP GL (${created.erpJournalNo}).`
          : `Charge ${created.chargeNo} created (ERP GL Sync: ${created.erpSyncStatus} — see Settings → Integration Ops).`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to issue fee charge.");
    }
  };

  const handleCreateWaiver = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createWaiver({
        studentId: Number(wStudentId),
        feeStructureId: wStructureId ? Number(wStructureId) : null,
        waiverType: wType,
        percentage: Number(wPercent) || 0,
        fixedAmount: 0,
        reason: wReason.trim(),
      });
      setWReason("");
      setNotice("Scholarship/waiver request submitted to ERP Workflow.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create waiver.");
    }
  };

  const handleCollectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payCharge) return;
    setError(null);
    setNotice(null);
    try {
      const isOnline = ["SSLCOMMERZ", "BKASH", "NAGAD"].includes(payChannel);
      if (isOnline) {
        const init = await initiateGatewayPayment({
          chargeId: payCharge.id,
          amount: Number(payAmount),
          gatewayProvider: payChannel,
        });
        const confirmed = await confirmGatewayPayment(init.gatewayTransactionRef, true);
        setNotice(
          `Online ${payChannel} payment ${confirmed.receiptNo} verified & synced to ERP GL (${confirmed.erpJournalNo || confirmed.erpSyncStatus}).`
        );
      } else {
        const paid = await recordCounterPayment({
          chargeId: payCharge.id,
          amount: Number(payAmount),
          paymentChannel: payChannel,
          remarks: `Counter receipt for ${payCharge.chargeNo}`,
        });
        setNotice(
          `Counter receipt ${paid.receiptNo} recorded & synced to ERP GL (${paid.erpJournalNo || paid.erpSyncStatus}).`
        );
      }
      setPayCharge(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/education" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <CreditCard size={22} className="text-accent-blue" />
              Academic Fees & ERP Finance Integration
            </h1>
            <p className="text-xs text-text-secondary">
              Zero duplicate GL — charges & receipts post directly to ERP Finance Journal Entries with idempotency, outbox retry & live reconciliation
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings/integration-ops" className="px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-xs font-semibold hover:border-accent-blue">
            Integration Outbox
          </Link>
          <button type="button" onClick={() => void loadAll()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* Live ERP Finance Reconciliation Banner */}
      {recon && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-bg-card border border-border-dim rounded-xl p-4">
            <div className="text-xs text-text-secondary uppercase">Total Billed</div>
            <div className="text-xl font-bold mt-1">{recon.totalBilledAmount}</div>
            <div className="text-[11px] text-text-secondary">ERP Synced: {recon.erpSyncedBilledAmount}</div>
          </div>
          <div className="bg-bg-card border border-border-dim rounded-xl p-4">
            <div className="text-xs text-text-secondary uppercase">Total Collected</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{recon.totalCollectedAmount}</div>
            <div className="text-[11px] text-text-secondary">ERP Synced: {recon.erpSyncedCollectedAmount}</div>
          </div>
          <div className="bg-bg-card border border-border-dim rounded-xl p-4">
            <div className="text-xs text-text-secondary uppercase">Variance (Billed / Paid)</div>
            <div className="text-xl font-bold mt-1">
              {recon.billingVariance} / {recon.collectionVariance}
            </div>
          </div>
          <div className="bg-bg-card border border-border-dim rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-text-secondary uppercase">ERP GL Reconciliation</div>
              <div className={`text-base font-bold mt-1 ${recon.reconciled ? "text-emerald-600" : "text-amber-600"}`}>
                {recon.reconciled ? "100% Reconciled" : `${recon.unsyncedChargeCount + recon.unsyncedPaymentCount} Unsynced`}
              </div>
            </div>
            {recon.reconciled ? <CheckCircle2 size={24} className="text-emerald-500" /> : <AlertTriangle size={24} className="text-amber-500" />}
          </div>
        </div>
      )}

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border-dim pb-3">
        {(
          [
            ["charges", `Student Charges (${charges.length})`],
            ["structures", `GL Fee Structures (${structures.length})`],
            ["waivers", `Scholarships & Waivers (${waivers.length})`],
            ["payments", `Receipts & Gateway (${payments.length})`],
          ] as Array<[TabKey, string]>
        ).map(([key, title]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === key ? "bg-accent-blue text-white" : "bg-bg-card border border-border-dim text-text-secondary"
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      {/* Tab 1: Student Charges */}
      {activeTab === "charges" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateCharge} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.studentLabel} *</label>
              <select value={chgStudentId} onChange={(e) => setChgStudentId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Fee Structure *</label>
              <select value={chgStructureId} onChange={(e) => setChgStructureId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {structures.map((f) => <option key={f.id} value={f.id}>{f.code} · {f.name} ({f.amount})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Due Date</label>
              <input type="date" value={chgDueDate} onChange={(e) => setChgDueDate(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Issue Charge & Post GL
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Charge No</th>
                  <th className="px-4 py-3 text-left">{labels.studentLabel} & Fee</th>
                  <th className="px-4 py-3 text-right">Net / Paid</th>
                  <th className="px-4 py-3 text-left">ERP GL Sync</th>
                  <th className="px-4 py-3 text-right">Collect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {charges.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No student fee charges yet.</td></tr>
                ) : (
                  charges.map((c) => {
                    const balance = Number(c.netAmount) - Number(c.paidAmount);
                    return (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold">{c.chargeNo}<div className="text-text-secondary">{c.status}</div></td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{studentMap.get(c.studentId) || `#${c.studentId}`}</div>
                          <div className="text-xs text-text-secondary">{structureMap.get(c.feeStructureId) || `#${c.feeStructureId}`} · Waiver: {c.waiverAmount}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-bold">{c.netAmount}</div>
                          <div className="text-xs text-emerald-700">Paid: {c.paidAmount}</div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className={`px-2 py-0.5 rounded-full font-semibold ${c.erpSyncStatus === "SYNCED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                            {c.erpSyncStatus}
                          </span>
                          {c.erpJournalNo && <div className="font-mono text-text-secondary mt-0.5">{c.erpJournalNo}</div>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {balance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayCharge(c);
                                setPayAmount(String(balance));
                                setPayChannel("CASH_COUNTER");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              Collect ({balance})
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Fee Structures */}
      {activeTab === "structures" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateStructure} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <input value={fsCode} onChange={(e) => setFsCode(e.target.value)} required placeholder="Code * (e.g. MBBS-TUITION)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={fsName} onChange={(e) => setFsName(e.target.value)} required placeholder="Fee Name * (e.g. Annual Tuition)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <select value={fsProgramId} onChange={(e) => setFsProgramId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">All {labels.programLabel}s</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={fsCycle} onChange={(e) => setFsCycle(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm">
                <option value="ANNUAL">Annual</option>
                <option value="SEMESTER">Semester</option>
                <option value="MONTHLY">Monthly</option>
                <option value="ONE_TIME">One-Time</option>
              </select>
              <input type="number" min={0} value={fsAmount} onChange={(e) => setFsAmount(Number(e.target.value))} placeholder="Amount" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
            </div>
            <select value={fsRevAcc} onChange={(e) => setFsRevAcc(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Revenue GL (Default 4010)</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
            <select value={fsArAcc} onChange={(e) => setFsArAcc(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Receivable GL (Default 1020)</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
            <select value={fsCashAcc} onChange={(e) => setFsCashAcc(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Cash/Bank GL (Default 1010)</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Add Fee Structure
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code & Name</th>
                  <th className="px-4 py-3 text-left">Cycle</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {structures.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-semibold">{f.code} · {f.name}</td>
                    <td className="px-4 py-3 text-xs">{f.billingCycle}</td>
                    <td className="px-4 py-3 text-right font-bold">{f.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Scholarships & Waivers */}
      {activeTab === "waivers" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateWaiver} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <select value={wStudentId} onChange={(e) => setWStudentId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">{labels.studentLabel} *</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
            </select>
            <select value={wStructureId} onChange={(e) => setWStructureId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">All Fees</option>
              {structures.map((f) => <option key={f.id} value={f.id}>{f.code}</option>)}
            </select>
            <select value={wType} onChange={(e) => setWType(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="MERIT">Merit Scholarship</option>
              <option value="NEED">Need-Based</option>
              <option value="SIBLING">Sibling Waiver</option>
              <option value="STAFF">Staff Quota</option>
            </select>
            <div className="flex gap-2">
              <input type="number" min={1} max={100} value={wPercent} onChange={(e) => setWPercent(Number(e.target.value))} placeholder="%" className="w-20 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              <input value={wReason} onChange={(e) => setWReason(e.target.value)} placeholder="Reason" className="flex-1 min-w-0 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold">Request Waiver</button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border-dim">
                {waivers.map((w) => (
                  <tr key={w.id}>
                    <td className="px-4 py-3 font-mono text-xs">{w.waiverNo}</td>
                    <td className="px-4 py-3">{studentMap.get(w.studentId) || `#${w.studentId}`}</td>
                    <td className="px-4 py-3 font-semibold">{w.waiverType} ({w.percentage}%)</td>
                    <td className="px-4 py-3 text-xs">{w.status}</td>
                    <td className="px-4 py-3 text-right">
                      {w.status === "PENDING" && (
                        <button type="button" onClick={() => void decideWaiver(w.id, true).then(loadAll)} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          <ShieldCheck size={12} /> Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Receipts & Gateway Payments */}
      {activeTab === "payments" && (
        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
              <tr>
                <th className="px-4 py-3 text-left">Receipt No</th>
                <th className="px-4 py-3 text-left">{labels.studentLabel}</th>
                <th className="px-4 py-3 text-left">Channel / Gateway Ref</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-left">ERP GL Journal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{p.receiptNo}</td>
                  <td className="px-4 py-3">{studentMap.get(p.studentId) || `#${p.studentId}`}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold">{p.paymentChannel}</span>
                    {p.gatewayTransactionRef && <div className="font-mono text-text-secondary">{p.gatewayTransactionRef}</div>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">{p.amount}</td>
                  <td className="px-4 py-3 text-xs font-mono">{p.erpJournalNo || p.erpSyncStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Collect Payment Modal (Counter + Online Gateway) */}
      {payCharge && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleCollectPayment} className="bg-bg-card border border-border-dim rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
              <Globe size={18} className="text-accent-blue" /> Collect Fee Payment · {payCharge.chargeNo}
            </h2>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Payment Channel</label>
              <select value={payChannel} onChange={(e) => setPayChannel(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="CASH_COUNTER">Cash Counter (ERP Receipt)</option>
                <option value="BANK_COUNTER">Bank Counter / Challan (ERP Receipt)</option>
                {features.onlinePaymentEnabled && (
                  <>
                    <option value="SSLCOMMERZ">Online Gateway — SSLCommerz</option>
                    <option value="BKASH">Online Gateway — bKash</option>
                    <option value="NAGAD">Online Gateway — Nagad</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Amount *</label>
              <input type="number" step="0.01" min="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayCharge(null)} className="px-4 py-2 rounded-lg border border-border-dim text-sm">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
                Confirm & Post to ERP GL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
