"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, ScanLine, Upload } from "lucide-react";
import {
  createRadiologyOrder,
  fetchPatients,
  fetchRadiologyOrders,
  saveRadiologyReport,
} from "@/services/hospital/hospital-service";
import { downloadStoredDocument, uploadDocument } from "@/services/shared/document-service";
import type { HmsPatientRecord, HmsRadiologyOrderRecord } from "@/types/hospital/hospital";

export default function HospitalRadiologyPage() {
  const [orders, setOrders] = useState<HmsRadiologyOrderRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    patientId: "",
    modality: "XRAY" as HmsRadiologyOrderRecord["modality"],
    studyName: "Chest X-Ray PA View",
    bodyPart: "Chest",
    priority: "ROUTINE" as HmsRadiologyOrderRecord["priority"],
  });

  const [reportingId, setReportingId] = useState<number | null>(null);
  const [reportForm, setReportForm] = useState({
    findings: "",
    impression: "",
    attachmentDocumentId: null as number | null,
    release: true,
  });
  const [uploading, setUploading] = useState(false);

  const reload = async () => {
    try {
      const [o, p] = await Promise.all([fetchRadiologyOrders(), fetchPatients(false)]);
      setOrders(o);
      setPatients(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load radiology orders.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchRadiologyOrders(), fetchPatients(false)])
      .then(([o, p]) => {
        if (cancelled) return;
        setOrders(o);
        setPatients(p);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load radiology module.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createRadiologyOrder({
        patientId: Number(form.patientId),
        modality: form.modality,
        studyName: form.studyName.trim(),
        bodyPart: form.bodyPart.trim(),
        priority: form.priority,
      });
      setNotice(`Radiology order ${created.orderNo} created.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create radiology order.");
    }
  };

  const handleUploadAttachment = async (file: File) => {
    if (!reportingId) return;
    setUploading(true);
    setError(null);
    try {
      const doc = await uploadDocument({
        file,
        moduleCode: "HOSPITAL",
        entityType: "HmsRadiologyOrder",
        entityId: String(reportingId),
        documentCategory: "RADIOLOGY_IMAGE",
      });
      setReportForm((prev) => ({ ...prev, attachmentDocumentId: doc.id }));
      setNotice(`Uploaded ${doc.originalFileName} (Document #${doc.id}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Attachment upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingId) return;
    setError(null);
    try {
      await saveRadiologyReport(reportingId, reportForm);
      setReportingId(null);
      setReportForm({ findings: "", impression: "", attachmentDocumentId: null, release: true });
      setNotice("Radiology report saved and released.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save radiology report.");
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
            <ScanLine size={22} className="text-purple-600" />
            Radiology & Imaging Orders
          </h1>
          <p className="text-xs text-text-secondary">
            Imaging orders, radiologist findings/impressions, secure report attachments & patient portal release (FR-HM-08)
          </p>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <form onSubmit={handleCreate} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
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
          <label className="text-[11px] font-bold uppercase text-text-secondary">Modality</label>
          <select
            value={form.modality}
            onChange={(e) => setForm({ ...form, modality: e.target.value as HmsRadiologyOrderRecord["modality"] })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="XRAY">X-RAY</option>
            <option value="CT">CT</option>
            <option value="MRI">MRI</option>
            <option value="ULTRASOUND">ULTRASOUND</option>
            <option value="ECG">ECG</option>
            <option value="ECHO">ECHO</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Study Name</label>
          <input
            required
            value={form.studyName}
            onChange={(e) => setForm({ ...form, studyName: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Body Part</label>
          <input
            value={form.bodyPart}
            onChange={(e) => setForm({ ...form, bodyPart: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-sm font-bold hover:bg-purple-700">
          Order Study
        </button>
      </form>

      {reportingId && (
        <form onSubmit={handleSaveReport} className="bg-purple-50 border border-purple-300 rounded-2xl p-5 space-y-3">
          <div className="font-bold text-sm text-purple-900">Radiologist Report for Order #{reportingId}</div>
          <textarea
            required
            rows={3}
            placeholder="Imaging Findings *"
            value={reportForm.findings}
            onChange={(e) => setReportForm({ ...reportForm, findings: e.target.value })}
            className="w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Final Impression *"
            value={reportForm.impression}
            onChange={(e) => setReportForm({ ...reportForm, impression: e.target.value })}
            className="w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-purple-300 bg-white text-xs font-semibold cursor-pointer">
              <Upload size={13} />
              {uploading ? "Uploading..." : reportForm.attachmentDocumentId ? `Attached Doc #${reportForm.attachmentDocumentId}` : "Attach Scan / PDF Report"}
              <input
                type="file"
                className="hidden"
                accept=".pdf,image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadAttachment(file);
                }}
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-purple-900">
              <input
                type="checkbox"
                checked={reportForm.release}
                onChange={(e) => setReportForm({ ...reportForm, release: e.target.checked })}
              />
              Release immediately to EMR & Patient Portal
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportingId(null)} className="px-3 py-1.5 rounded-lg border border-purple-300 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold">Save & Release Report</button>
          </div>
        </form>
      )}

      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
            <tr>
              <th className="text-left px-4 py-3">Order No</th>
              <th className="text-left px-4 py-3">Patient</th>
              <th className="text-left px-4 py-3">Modality / Study</th>
              <th className="text-left px-4 py-3">Impression</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {orders.map((o) => {
              const pt = patientMap.get(o.patientId);
              return (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">{o.orderNo}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{pt?.fullName || `Patient #${o.patientId}`}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{o.modality} · {o.studyName}</div>
                    <div className="text-text-secondary">{o.bodyPart || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-xs max-w-xs truncate">{o.impression || "Pending report"}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      o.status === "RELEASED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"
                    }`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {o.attachmentDocumentId && (
                      <button
                        type="button"
                        onClick={() => void downloadStoredDocument(o.attachmentDocumentId!, `${o.orderNo}-report`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-dim bg-bg-surface text-xs font-semibold"
                      >
                        <Download size={12} /> Scan
                      </button>
                    )}
                    {o.status !== "RELEASED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportingId(o.id);
                          setReportForm({
                            findings: o.findings || "",
                            impression: o.impression || "",
                            attachmentDocumentId: o.attachmentDocumentId ?? null,
                            release: true,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-bold"
                      >
                        Enter Report
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-secondary text-sm">
                  No radiology orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
