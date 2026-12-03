"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CreditCard, RefreshCw } from "lucide-react";
import {
  confirmOnlineHospitalPayment,
  createHospitalBill,
  createServicePrice,
  fetchHospitalBillingReconciliation,
  fetchHospitalBills,
  fetchHospitalPayments,
  fetchPatients,
  fetchServicePrices,
  recordHospitalPayment,
  retryHospitalBillingSync,
} from "@/services/hospital/hospital-service";
import type {
  HmsBillingReconciliation,
  HmsBillRecord,
  HmsPatientRecord,
  HmsPaymentRecord,
  HmsServicePriceRecord,
} from "@/types/hospital/hospital";

export default function HospitalBillingPage() {
  const [services, setServices] = useState<HmsServicePriceRecord[]>([]);
  const [bills, setBills] = useState<HmsBillRecord[]>([]);
  const [payments, setPayments] = useState<HmsPaymentRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [recon, setRecon] = useState<HmsBillingReconciliation | null>(null);
  const [tab, setTab] = useState<"bills" | "payments" | "catalog" | "reconciliation">("bills");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [billForm, setBillForm] = useState({
    patientId: "",
    billType: "OPD" as HmsBillRecord["billType"],
    servicePriceId: "",
    description: "OPD Consultation Fee",
    quantity: "1",
    unitPrice: "800",
    discountAmount: "0",
  });

  const [payForm, setPayForm] = useState({
    billId: "",
    paymentType: "PAYMENT" as HmsPaymentRecord["paymentType"],
    paymentChannel: "CASH" as HmsPaymentRecord["paymentChannel"],
    amount: "",
    remarks: "",
    onlineInitiateOnly: false,
  });

  const [svcForm, setSvcForm] = useState({
    serviceCode: "",
    serviceName: "",
    category: "OPD" as HmsServicePriceRecord["category"],
    unitPrice: "500",
  });

  const reload = async () => {
    try {
      const [s, b, p, pts, rc] = await Promise.all([
        fetchServicePrices(),
        fetchHospitalBills(),
        fetchHospitalPayments(),
        fetchPatients(false),
        fetchHospitalBillingReconciliation(),
      ]);
      setServices(s);
      setBills(b);
      setPayments(p);
      setPatients(pts);
      setRecon(rc);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hospital billing.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchServicePrices(),
      fetchHospitalBills(),
      fetchHospitalPayments(),
      fetchPatients(false),
      fetchHospitalBillingReconciliation(),
    ])
      .then(([s, b, p, pts, rc]) => {
        if (cancelled) return;
        setServices(s);
        setBills(b);
        setPayments(p);
        setPatients(pts);
        setRecon(rc);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load billing module.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const billMap = new Map(bills.map((b) => [b.id, b]));

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await createHospitalBill({
        patientId: Number(billForm.patientId),
        billType: billForm.billType,
        discountAmount: Number(billForm.discountAmount) || 0,
        items: [
          {
            servicePriceId: billForm.servicePriceId ? Number(billForm.servicePriceId) : null,
            description: billForm.description.trim(),
            quantity: Number(billForm.quantity) || 1,
            unitPrice: Number(billForm.unitPrice) || 0,
          },
        ],
      });
      setNotice(`Bill ${res.bill.billNo} created (ERP GL Sync: ${res.bill.erpSyncStatus}${res.bill.erpJournalNo ? ` · ${res.bill.erpJournalNo}` : ""}).`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create bill.");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const pay = await recordHospitalPayment({
        billId: Number(payForm.billId),
        paymentType: payForm.paymentType,
        paymentChannel: payForm.paymentChannel,
        amount: Number(payForm.amount),
        remarks: payForm.remarks.trim() || undefined,
        onlineInitiateOnly: payForm.onlineInitiateOnly,
      });
      setPayForm((prev) => ({ ...prev, amount: "", remarks: "" }));
      setNotice(
        pay.status === "INITIATED"
          ? `Online gateway payment ${pay.receiptNo} initiated (${pay.gatewayReference}). Click Confirm to settle & post GL.`
          : `Receipt ${pay.receiptNo} posted (ERP GL: ${pay.erpSyncStatus}${pay.erpJournalNo ? ` · ${pay.erpJournalNo}` : ""}).`
      );
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed.");
    }
  };

  const handleConfirmOnline = async (id: number) => {
    setError(null);
    try {
      const pay = await confirmOnlineHospitalPayment(id);
      setNotice(`Online payment ${pay.receiptNo} confirmed & posted to ERP GL (${pay.erpJournalNo || pay.erpSyncStatus}).`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Confirmation failed.");
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createServicePrice({
        serviceCode: svcForm.serviceCode.trim(),
        serviceName: svcForm.serviceName.trim(),
        category: svcForm.category,
        unitPrice: Number(svcForm.unitPrice) || 0,
      });
      setSvcForm({ serviceCode: "", serviceName: "", category: "OPD", unitPrice: "500" });
      setNotice("Service price added to hospital catalog.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save service.");
    }
  };

  const handleRetrySync = async () => {
    setError(null);
    try {
      const res = await retryHospitalBillingSync();
      setNotice(`Retried ${res.retriedBills} bill(s) and ${res.retriedPayments} payment(s) against ERP Finance GL.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <CreditCard size={22} className="text-emerald-600" />
              Hospital Billing, Deposits & ERP Finance GL
            </h1>
            <p className="text-xs text-text-secondary">
              Counter & online gateway payments, IPD deposits, refunds, direct balanced GL posting & live reconciliation (FR-HM-12..13, AC-10)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(["bills", "payments", "catalog", "reconciliation"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${
                tab === t ? "bg-emerald-600 text-white border-emerald-600" : "bg-bg-card text-text-secondary border-border-dim"
              }`}
            >
              {t === "reconciliation" ? "ERP Reconciliation" : t}
            </button>
          ))}
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {tab === "bills" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateBill} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Patient *</label>
              <select
                required
                value={billForm.patientId}
                onChange={(e) => setBillForm({ ...billForm, patientId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Bill Type</label>
              <select
                value={billForm.billType}
                onChange={(e) => setBillForm({ ...billForm, billType: e.target.value as HmsBillRecord["billType"] })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="OPD">OPD</option>
                <option value="IPD">IPD</option>
                <option value="DIAGNOSTIC">DIAGNOSTIC</option>
                <option value="PHARMACY">PHARMACY</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Service Catalog</label>
              <select
                value={billForm.servicePriceId}
                onChange={(e) => {
                  const id = e.target.value;
                  const sp = services.find((s) => String(s.id) === id);
                  setBillForm((prev) => ({
                    ...prev,
                    servicePriceId: id,
                    description: sp ? sp.serviceName : prev.description,
                    unitPrice: sp ? String(sp.unitPrice) : prev.unitPrice,
                  }));
                }}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Custom Line --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.serviceCode} · {s.serviceName} ({s.unitPrice})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Line Description</label>
              <input
                required
                value={billForm.description}
                onChange={(e) => setBillForm({ ...billForm, description: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Unit Price / Disc</label>
              <div className="flex gap-1 mt-1">
                <input
                  type="number"
                  required
                  value={billForm.unitPrice}
                  onChange={(e) => setBillForm({ ...billForm, unitPrice: e.target.value })}
                  className="w-1/2 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Disc"
                  value={billForm.discountAmount}
                  onChange={(e) => setBillForm({ ...billForm, discountAmount: e.target.value })}
                  className="w-1/2 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm"
                />
              </div>
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700">
              Generate Bill
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Bill No</th>
                  <th className="text-left px-4 py-3">Patient</th>
                  <th className="text-right px-4 py-3">Net / Paid / Refund</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">ERP Finance GL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {bills.map((b) => {
                  const pt = patientMap.get(b.patientId);
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold">
                        {b.billNo} <span className="text-text-secondary font-normal">({b.billType})</span>
                      </td>
                      <td className="px-4 py-3 text-xs">{pt?.fullName || `Patient #${b.patientId}`}</td>
                      <td className="px-4 py-3 text-right text-xs font-mono">
                        Net {b.netAmount} · Paid {b.paidAmount} {b.refundedAmount > 0 ? `· Ref ${b.refundedAmount}` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-bg-surface border border-border-dim">
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono">
                        <span className={b.erpSyncStatus === "SYNCED" ? "text-emerald-700 font-bold" : "text-red-600 font-bold"}>
                          {b.erpSyncStatus}
                        </span>
                        {b.erpJournalNo && <span className="text-text-secondary ml-1">({b.erpJournalNo})</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-6">
          <form onSubmit={handleRecordPayment} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="text-[11px] font-bold uppercase text-text-secondary">Hospital Bill *</label>
              <select
                required
                value={payForm.billId}
                onChange={(e) => setPayForm({ ...payForm, billId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select Bill --</option>
                {bills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.billNo} · Net {b.netAmount} / Paid {b.paidAmount} ({b.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Type</label>
              <select
                value={payForm.paymentType}
                onChange={(e) => setPayForm({ ...payForm, paymentType: e.target.value as HmsPaymentRecord["paymentType"] })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="PAYMENT">PAYMENT</option>
                <option value="DEPOSIT">IPD DEPOSIT</option>
                <option value="REFUND">REFUND</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Channel</label>
              <select
                value={payForm.paymentChannel}
                onChange={(e) => {
                  const ch = e.target.value as HmsPaymentRecord["paymentChannel"];
                  setPayForm({
                    ...payForm,
                    paymentChannel: ch,
                    onlineInitiateOnly: ch === "SSLCOMMERZ" || ch === "BKASH" || ch === "NAGAD",
                  });
                }}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="CASH">CASH (Counter)</option>
                <option value="CARD">CARD (POS)</option>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                <option value="SSLCOMMERZ">SSLCOMMERZ (Online)</option>
                <option value="BKASH">bKash (Online)</option>
                <option value="NAGAD">Nagad (Online)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Amount *</label>
              <input
                type="number"
                required
                min="1"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">
              {payForm.onlineInitiateOnly ? "Initiate Gateway" : "Post Receipt"}
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Receipt</th>
                  <th className="text-left px-4 py-3">Bill</th>
                  <th className="text-left px-4 py-3">Type / Channel</th>
                  <th className="text-right px-4 py-3">Amount</th>
                  <th className="text-left px-4 py-3">Status / ERP GL</th>
                  <th className="text-right px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{p.receiptNo}</td>
                    <td className="px-4 py-3 font-mono text-xs">{billMap.get(p.billId)?.billNo || `#${p.billId}`}</td>
                    <td className="px-4 py-3 text-xs">{p.paymentType} · {p.paymentChannel}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold">{p.amount}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold">{p.status}</span> · {p.erpSyncStatus}{" "}
                      {p.erpJournalNo && <span className="text-text-secondary">({p.erpJournalNo})</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.status === "INITIATED" && (
                        <button
                          type="button"
                          onClick={() => void handleConfirmOnline(p.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                        >
                          <CheckCircle2 size={12} /> Confirm Gateway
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

      {tab === "catalog" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateService} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <input required placeholder="Service Code (e.g. OPD-CONS)" value={svcForm.serviceCode} onChange={(e) => setSvcForm({ ...svcForm, serviceCode: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input required placeholder="Service Name" value={svcForm.serviceName} onChange={(e) => setSvcForm({ ...svcForm, serviceName: e.target.value })} className="md:col-span-2 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <select value={svcForm.category} onChange={(e) => setSvcForm({ ...svcForm, category: e.target.value as HmsServicePriceRecord["category"] })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="OPD">OPD</option>
              <option value="IPD">IPD</option>
              <option value="LAB">LAB</option>
              <option value="RADIOLOGY">RADIOLOGY</option>
              <option value="PHARMACY">PHARMACY</option>
              <option value="PROCEDURE">PROCEDURE</option>
            </select>
            <div className="flex gap-2">
              <input type="number" required value={svcForm.unitPrice} onChange={(e) => setSvcForm({ ...svcForm, unitPrice: e.target.value })} className="w-1/2 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              <button type="submit" className="w-1/2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Add</button>
            </div>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Code</th>
                  <th className="text-left px-4 py-3">Service Name</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-right px-4 py-3">Unit Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {services.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{s.serviceCode}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{s.serviceName}</td>
                    <td className="px-4 py-3 text-xs">{s.category}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold">{s.unitPrice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "reconciliation" && recon && (
        <div className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Live Hospital ↔ ERP Finance GL Reconciliation (AC-10)</h2>
              <p className="text-xs text-text-secondary">
                Verifies every hospital bill, deposit, payment & refund matches posted ERP Journal Entries with zero variance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRetrySync()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              <RefreshCw size={14} /> Retry Failed GL Postings
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-bg-surface border border-border-dim rounded-xl p-4">
              <div className="text-xs text-text-secondary">Total Billed / Synced</div>
              <div className="text-lg font-bold mt-1">{recon.totalBilledAmount} / {recon.erpSyncedBilledAmount}</div>
              <div className="text-xs text-text-secondary mt-1">Variance: {recon.billingVariance}</div>
            </div>
            <div className="bg-bg-surface border border-border-dim rounded-xl p-4">
              <div className="text-xs text-text-secondary">Collected / Refunded</div>
              <div className="text-lg font-bold mt-1">{recon.totalCollectedAmount} / {recon.totalRefundedAmount}</div>
              <div className="text-xs text-text-secondary mt-1">Net Cash: {recon.netCollectedAmount}</div>
            </div>
            <div className="bg-bg-surface border border-border-dim rounded-xl p-4">
              <div className="text-xs text-text-secondary">ERP Synced Net Cash</div>
              <div className="text-lg font-bold mt-1">{recon.erpSyncedNetCashAmount}</div>
              <div className="text-xs text-text-secondary mt-1">Cash Variance: {recon.cashVariance}</div>
            </div>
            <div className={`rounded-xl p-4 border ${recon.reconciled ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-300"}`}>
              <div className="text-xs font-bold uppercase">Reconciliation Status</div>
              <div className={`text-lg font-bold mt-1 ${recon.reconciled ? "text-emerald-800" : "text-amber-900"}`}>
                {recon.reconciled ? "100% RECONCILED" : "ATTENTION NEEDED"}
              </div>
              <div className="text-xs mt-1">
                Unsynced Bills: {recon.unsyncedBillCount} · Payments: {recon.unsyncedPaymentCount}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
