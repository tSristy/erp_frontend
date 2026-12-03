"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FlaskConical, TestTube2 } from "lucide-react";
import {
  collectLabSample,
  createLabOrder,
  enterLabResult,
  fetchLabOrders,
  fetchPatients,
  validateLabOrder,
} from "@/services/hospital/hospital-service";
import type { HmsLabOrderRecord, HmsPatientRecord } from "@/types/hospital/hospital";

export default function HospitalLaboratoryPage() {
  const [orders, setOrders] = useState<HmsLabOrderRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    patientId: "",
    testCode: "CBC",
    testName: "Complete Blood Count",
    sampleType: "EDTA Whole Blood",
    priority: "ROUTINE" as HmsLabOrderRecord["priority"],
  });

  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [resultForm, setResultForm] = useState({
    resultValue: "",
    unit: "g/dL",
    referenceRange: "12.0 - 16.5",
    abnormalFlag: false,
    resultNotes: "",
  });

  const reload = async () => {
    try {
      const [o, p] = await Promise.all([fetchLabOrders(), fetchPatients(false)]);
      setOrders(o);
      setPatients(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load lab orders.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchLabOrders(), fetchPatients(false)])
      .then(([o, p]) => {
        if (cancelled) return;
        setOrders(o);
        setPatients(p);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load laboratory LIS.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createLabOrder({
        patientId: Number(form.patientId),
        testCode: form.testCode.trim(),
        testName: form.testName.trim(),
        sampleType: form.sampleType.trim(),
        priority: form.priority,
      });
      setNotice(`Lab order ${created.orderNo} created.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create lab order.");
    }
  };

  const handleCollect = async (id: number) => {
    setError(null);
    try {
      await collectLabSample(id);
      setNotice("Sample collected & barcoded.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sample collection failed.");
    }
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrderId) return;
    setError(null);
    try {
      await enterLabResult(editingOrderId, resultForm);
      setEditingOrderId(null);
      setResultForm({ resultValue: "", unit: "g/dL", referenceRange: "12.0 - 16.5", abnormalFlag: false, resultNotes: "" });
      setNotice("Lab result recorded. Ready for clinician validation & release.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save lab result.");
    }
  };

  const handleValidate = async (id: number) => {
    setError(null);
    try {
      await validateLabOrder(id, true);
      setNotice("Lab result validated & released to EMR and Patient Portal.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Validation failed.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <FlaskConical size={22} className="text-cyan-600" />
            Laboratory Information System (LIS)
          </h1>
          <p className="text-xs text-text-secondary">
            Order → Sample Barcode → Result Entry → Clinician Validation & Audited Release (FR-HM-07)
          </p>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <form onSubmit={handleOrder} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="text-[11px] font-bold uppercase text-text-secondary">Patient *</label>
          <select
            required
            value={form.patientId}
            onChange={(e) => setForm({ ...form, patientId: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="">-- Select Patient --</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Test Code</label>
          <input
            required
            value={form.testCode}
            onChange={(e) => setForm({ ...form, testCode: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Test Name</label>
          <input
            required
            value={form.testName}
            onChange={(e) => setForm({ ...form, testName: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Priority</label>
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value as HmsLabOrderRecord["priority"] })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="ROUTINE">ROUTINE</option>
            <option value="URGENT">URGENT</option>
            <option value="STAT">STAT</option>
          </select>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-bold hover:bg-cyan-700">
          Create Lab Order
        </button>
      </form>

      {editingOrderId && (
        <form onSubmit={handleSaveResult} className="bg-cyan-50 border border-cyan-300 rounded-2xl p-5 space-y-3">
          <div className="font-bold text-sm text-cyan-900">Enter Result for Lab Order #{editingOrderId}</div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              placeholder="Result Value *"
              value={resultForm.resultValue}
              onChange={(e) => setResultForm({ ...resultForm, resultValue: e.target.value })}
              className="rounded-lg border border-cyan-300 bg-white px-3 py-2 text-sm"
            />
            <input
              placeholder="Unit (e.g. g/dL)"
              value={resultForm.unit}
              onChange={(e) => setResultForm({ ...resultForm, unit: e.target.value })}
              className="rounded-lg border border-cyan-300 bg-white px-3 py-2 text-sm"
            />
            <input
              placeholder="Reference Range"
              value={resultForm.referenceRange}
              onChange={(e) => setResultForm({ ...resultForm, referenceRange: e.target.value })}
              className="rounded-lg border border-cyan-300 bg-white px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-bold text-red-700">
              <input
                type="checkbox"
                checked={resultForm.abnormalFlag}
                onChange={(e) => setResultForm({ ...resultForm, abnormalFlag: e.target.checked })}
              />
              Abnormal / Critical Flag
            </label>
          </div>
          <input
            placeholder="Lab technician notes"
            value={resultForm.resultNotes}
            onChange={(e) => setResultForm({ ...resultForm, resultNotes: e.target.value })}
            className="w-full rounded-lg border border-cyan-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingOrderId(null)} className="px-3 py-1.5 rounded-lg border border-cyan-300 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-bold">Save Result</button>
          </div>
        </form>
      )}

      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
            <tr>
              <th className="text-left px-4 py-3">Order</th>
              <th className="text-left px-4 py-3">Patient</th>
              <th className="text-left px-4 py-3">Test</th>
              <th className="text-left px-4 py-3">Result</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Workflow</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {orders.map((o) => {
              const pt = patientMap.get(o.patientId);
              return (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="font-bold">{o.orderNo}</div>
                    {o.sampleBarcode && <div className="text-[11px] text-text-secondary">Barcode: {o.sampleBarcode}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{pt?.fullName || `Patient #${o.patientId}`}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{o.testCode} · {o.testName}</div>
                    <div className="text-text-secondary">{o.priority}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {o.resultValue ? (
                      <span className={o.abnormalFlag ? "text-red-700 font-bold" : "text-text-primary"}>
                        {o.resultValue} {o.unit || ""} {o.referenceRange ? `(Ref: ${o.referenceRange})` : ""}
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      o.status === "RELEASED"
                        ? "bg-emerald-100 text-emerald-800"
                        : o.status === "RESULT_ENTERED"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                    }`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {o.status === "ORDERED" && (
                      <button
                        type="button"
                        onClick={() => void handleCollect(o.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 border border-cyan-300 text-cyan-800 text-xs font-semibold"
                      >
                        <TestTube2 size={12} /> Collect Sample
                      </button>
                    )}
                    {(o.status === "SAMPLE_COLLECTED" || o.status === "RESULT_ENTERED") && (
                      <button
                        type="button"
                        onClick={() => setEditingOrderId(o.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-300 text-indigo-800 text-xs font-semibold"
                      >
                        Enter Result
                      </button>
                    )}
                    {(o.status === "RESULT_ENTERED" || o.status === "VALIDATED") && (
                      <button
                        type="button"
                        onClick={() => void handleValidate(o.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                      >
                        <CheckCircle2 size={12} /> Validate & Release
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-secondary text-sm">
                  No laboratory orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
