"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Pill, Plus, ShieldAlert } from "lucide-react";
import { fetchWarehouseOptions } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import {
  createFormularyItem,
  dispenseMedicine,
  fetchDispenses,
  fetchFormulary,
  fetchPatients,
  fetchPharmacyAlerts,
  fetchPrescriptions,
} from "@/services/hospital/hospital-service";
import type {
  HmsDispenseRecord,
  HmsFormularyItemRecord,
  HmsPatientRecord,
  HmsPharmacyAlerts,
  HmsPrescriptionRecord,
} from "@/types/hospital/hospital";

export default function HospitalPharmacyPage() {
  const [formulary, setFormulary] = useState<HmsFormularyItemRecord[]>([]);
  const [dispenses, setDispenses] = useState<HmsDispenseRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<HmsPrescriptionRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [alerts, setAlerts] = useState<HmsPharmacyAlerts | null>(null);
  const [warehouses, setWarehouses] = useState<InventorySelectOption[]>([]);
  const [locations, setLocations] = useState<InventorySelectOption[]>([]);
  const [tab, setTab] = useState<"dispense" | "formulary" | "alerts">("dispense");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dispForm, setDispForm] = useState({
    prescriptionId: "",
    patientId: "",
    formularyItemId: "",
    locationId: "",
    quantity: "10",
  });

  const [drugForm, setDrugForm] = useState({
    drugCode: "",
    genericName: "",
    brandName: "",
    strength: "500mg",
    dosageForm: "TABLET",
    erpProductId: "",
    erpWarehouseId: "",
    erpLocationId: "",
    unitPrice: "10",
    reorderLevel: "20",
    nearExpiryDays: "60",
    controlledSubstance: false,
  });

  const reload = async () => {
    try {
      const [f, d, rx, pts, al] = await Promise.all([
        fetchFormulary(),
        fetchDispenses(),
        fetchPrescriptions(),
        fetchPatients(false),
        fetchPharmacyAlerts(),
      ]);
      setFormulary(f);
      setDispenses(d);
      setPrescriptions(rx);
      setPatients(pts);
      setAlerts(al);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pharmacy data.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchFormulary(),
      fetchDispenses(),
      fetchPrescriptions(),
      fetchPatients(false),
      fetchPharmacyAlerts(),
      fetchWarehouseOptions().catch(() => []),
      fetchLocationOptions().catch(() => []),
    ])
      .then(([f, d, rx, pts, al, whs, locs]) => {
        if (cancelled) return;
        setFormulary(f);
        setDispenses(d);
        setPrescriptions(rx);
        setPatients(pts);
        setAlerts(al);
        setWarehouses(whs);
        setLocations(locs);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load pharmacy.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const formularyMap = new Map(formulary.map((f) => [f.id, f]));

  const selectedDispenseDrug = useMemo(
    () => formulary.find((f) => String(f.id) === String(dispForm.formularyItemId)),
    [formulary, dispForm.formularyItemId],
  );
  const dispWarehouseId = selectedDispenseDrug?.erpWarehouseId ? String(selectedDispenseDrug.erpWarehouseId) : "";
  const isDispBinManaged = useMemo(
    () => Boolean(dispWarehouseId && warehouses.find((w) => String(w.value) === dispWarehouseId)?.binManaged),
    [warehouses, dispWarehouseId],
  );
  const dispLocationOptions = useMemo(
    () =>
      dispWarehouseId
        ? locations.filter((l) => !l.warehouseId || String(l.warehouseId) === dispWarehouseId)
        : [],
    [locations, dispWarehouseId],
  );

  const isDrugFormBinManaged = useMemo(
    () =>
      Boolean(
        drugForm.erpWarehouseId &&
          warehouses.find((w) => String(w.value) === String(drugForm.erpWarehouseId))?.binManaged,
      ),
    [warehouses, drugForm.erpWarehouseId],
  );
  const drugFormLocationOptions = useMemo(
    () =>
      drugForm.erpWarehouseId
        ? locations.filter((l) => !l.warehouseId || String(l.warehouseId) === String(drugForm.erpWarehouseId))
        : [],
    [locations, drugForm.erpWarehouseId],
  );

  const handleDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const effectiveLocId = dispForm.locationId || (selectedDispenseDrug?.erpLocationId ? String(selectedDispenseDrug.erpLocationId) : "");
    if (isDispBinManaged && !effectiveLocId) {
      setError("Bin / Location is required to dispense from this bin-managed ERP warehouse.");
      return;
    }
    try {
      const rec = await dispenseMedicine({
        prescriptionId: dispForm.prescriptionId ? Number(dispForm.prescriptionId) : null,
        patientId: dispForm.patientId ? Number(dispForm.patientId) : null,
        formularyItemId: Number(dispForm.formularyItemId),
        locationId: effectiveLocId ? Number(effectiveLocId) : null,
        quantity: Number(dispForm.quantity),
      });
      setNotice(
        `Dispensed ${rec.dispenseNo} (ERP Stock Sync: ${rec.erpStockStatus}${rec.batchNo ? `, FEFO Batch ${rec.batchNo}` : ""}).`
      );
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispensing failed.");
    }
  };

  const handleCreateDrug = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (isDrugFormBinManaged && !drugForm.erpLocationId) {
      setError("Default Bin / Location is required for a bin-managed ERP warehouse.");
      return;
    }
    try {
      await createFormularyItem({
        drugCode: drugForm.drugCode.trim(),
        genericName: drugForm.genericName.trim(),
        brandName: drugForm.brandName.trim() || undefined,
        strength: drugForm.strength.trim() || undefined,
        dosageForm: drugForm.dosageForm,
        erpProductId: drugForm.erpProductId ? Number(drugForm.erpProductId) : null,
        erpWarehouseId: drugForm.erpWarehouseId ? Number(drugForm.erpWarehouseId) : null,
        erpLocationId: drugForm.erpLocationId ? Number(drugForm.erpLocationId) : null,
        unitPrice: Number(drugForm.unitPrice) || 0,
        reorderLevel: Number(drugForm.reorderLevel) || 10,
        nearExpiryDays: Number(drugForm.nearExpiryDays) || 60,
        controlledSubstance: drugForm.controlledSubstance,
      });
      setDrugForm({
        drugCode: "",
        genericName: "",
        brandName: "",
        strength: "500mg",
        dosageForm: "TABLET",
        erpProductId: "",
        erpWarehouseId: "",
        erpLocationId: "",
        unitPrice: "10",
        reorderLevel: "20",
        nearExpiryDays: "60",
        controlledSubstance: false,
      });
      setNotice("Formulary item saved and linked to ERP Inventory.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save formulary item.");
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
              <Pill size={22} className="text-rose-600" />
              Hospital Pharmacy & FEFO Dispensing
            </h1>
            <p className="text-xs text-text-secondary">
              ERP Inventory-backed FEFO batch dispensing, expired-batch blocking & single-post stock deduction (FR-HM-09..11, FR-HM-20)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(["dispense", "formulary", "alerts"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                tab === t ? "bg-rose-600 text-white border-rose-600" : "bg-bg-card text-text-secondary border-border-dim"
              }`}
            >
              {t === "dispense"
                ? "Dispense Rx"
                : t === "formulary"
                  ? `Formulary (${formulary.length})`
                  : `Stock & Expiry Alerts (${(alerts?.lowStockCount ?? 0) + (alerts?.nearExpiryCount ?? 0) + (alerts?.expiredCount ?? 0)})`}
            </button>
          ))}
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {tab === "dispense" && (
        <div className="space-y-6">
          <form onSubmit={handleDispense} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Active Prescription</label>
              <select
                value={dispForm.prescriptionId}
                onChange={(e) => {
                  const rxId = e.target.value;
                  const rx = prescriptions.find((r) => String(r.id) === rxId);
                  setDispForm((prev) => ({
                    ...prev,
                    prescriptionId: rxId,
                    patientId: rx ? String(rx.patientId) : prev.patientId,
                    quantity: rx ? String(Math.max(1, rx.quantityPrescribed - rx.quantityDispensed)) : prev.quantity,
                  }));
                }}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Optional / OTC Rx --</option>
                {prescriptions
                  .filter((r) => r.status === "ACTIVE" || r.status === "PARTIALLY_DISPENSED")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.prescriptionNo} · {r.medicineName} ({r.quantityDispensed}/{r.quantityPrescribed})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Patient *</label>
              <select
                required={!dispForm.prescriptionId}
                value={dispForm.patientId}
                onChange={(e) => setDispForm({ ...dispForm, patientId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select Patient --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Formulary Drug *</label>
              <select
                required
                value={dispForm.formularyItemId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const matched = formulary.find((f) => String(f.id) === nextId);
                  setDispForm({
                    ...dispForm,
                    formularyItemId: nextId,
                    locationId: matched?.erpLocationId ? String(matched.erpLocationId) : "",
                  });
                }}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select Drug --</option>
                {formulary.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.drugCode} · {f.genericName} {f.strength || ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">
                Bin / Location {isDispBinManaged ? "*" : ""}
              </label>
              <select
                required={isDispBinManaged}
                disabled={!dispWarehouseId}
                value={dispForm.locationId}
                onChange={(e) => setDispForm({ ...dispForm, locationId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm disabled:opacity-60"
              >
                <option value="">-- Select Bin --</option>
                {dispLocationOptions.map((loc) => (
                  <option key={loc.value} value={loc.value}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Qty *</label>
              <input
                type="number"
                min="1"
                required
                value={dispForm.quantity}
                onChange={(e) => setDispForm({ ...dispForm, quantity: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700">
              Dispense (FEFO)
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Dispense No</th>
                  <th className="text-left px-4 py-3">Patient</th>
                  <th className="text-left px-4 py-3">Medicine</th>
                  <th className="text-left px-4 py-3">FEFO Batch / Expiry</th>
                  <th className="text-right px-4 py-3">Qty / Total</th>
                  <th className="text-left px-4 py-3">ERP Stock Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {dispenses.map((d) => {
                  const pt = patientMap.get(d.patientId);
                  const dr = formularyMap.get(d.formularyItemId);
                  return (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold">{d.dispenseNo}</td>
                      <td className="px-4 py-3 text-xs">{pt?.fullName || `Patient #${d.patientId}`}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{dr?.genericName || `Drug #${d.formularyItemId}`}</td>
                      <td className="px-4 py-3 text-xs font-mono">
                        {d.batchNo || "Auto / Non-Batch"} {d.expiryDate ? `(Exp ${d.expiryDate})` : ""}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold">
                        {d.quantityDispensed} · {d.totalAmount}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          d.erpStockStatus === "SYNCED"
                            ? "bg-emerald-100 text-emerald-800"
                            : d.erpStockStatus === "FAILED"
                              ? "bg-red-100 text-red-800"
                              : "bg-slate-100 text-slate-700"
                        }`}>
                          {d.erpStockStatus}
                        </span>
                        {d.erpStockError && <div className="text-[10px] text-red-600 mt-0.5">{d.erpStockError}</div>}
                      </td>
                    </tr>
                  );
                })}
                {dispenses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-text-secondary text-sm">
                      No pharmacy dispenses yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "formulary" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateDrug} className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-base flex items-center gap-2"><Plus size={16} /> Add Formulary Medicine (Linked to ERP Product)</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input required placeholder="Drug Code (e.g. PAR-500)" value={drugForm.drugCode} onChange={(e) => setDrugForm({ ...drugForm, drugCode: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <input required placeholder="Generic Name (e.g. Paracetamol)" value={drugForm.genericName} onChange={(e) => setDrugForm({ ...drugForm, genericName: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <input placeholder="Brand Name (e.g. Napa)" value={drugForm.brandName} onChange={(e) => setDrugForm({ ...drugForm, brandName: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <input placeholder="Strength (e.g. 500mg)" value={drugForm.strength} onChange={(e) => setDrugForm({ ...drugForm, strength: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <input type="number" placeholder="ERP Product ID (optional)" value={drugForm.erpProductId} onChange={(e) => setDrugForm({ ...drugForm, erpProductId: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <select
                value={drugForm.erpWarehouseId}
                onChange={(e) => setDrugForm({ ...drugForm, erpWarehouseId: e.target.value, erpLocationId: "" })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">ERP Warehouse (optional)</option>
                {warehouses.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
              <select
                required={isDrugFormBinManaged}
                disabled={!drugForm.erpWarehouseId}
                value={drugForm.erpLocationId}
                onChange={(e) => setDrugForm({ ...drugForm, erpLocationId: e.target.value })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm disabled:opacity-60"
              >
                <option value="">Default Bin / Location {isDrugFormBinManaged ? "*" : "(optional)"}</option>
                {drugFormLocationOptions.map((loc) => (
                  <option key={loc.value} value={loc.value}>
                    {loc.label}
                  </option>
                ))}
              </select>
              <input type="number" placeholder="Unit Price" value={drugForm.unitPrice} onChange={(e) => setDrugForm({ ...drugForm, unitPrice: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              <input type="number" placeholder="Reorder Level" value={drugForm.reorderLevel} onChange={(e) => setDrugForm({ ...drugForm, reorderLevel: e.target.value })} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={drugForm.controlledSubstance} onChange={(e) => setDrugForm({ ...drugForm, controlledSubstance: e.target.checked })} />
                Controlled Substance (Narcotic / Restricted)
              </label>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold">Save Formulary Item</button>
            </div>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Code</th>
                  <th className="text-left px-4 py-3">Generic / Brand</th>
                  <th className="text-left px-4 py-3">ERP Link</th>
                  <th className="text-right px-4 py-3">Unit Price</th>
                  <th className="text-right px-4 py-3">Reorder / Expiry Alert</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {formulary.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{f.drugCode}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">{f.genericName} {f.strength}</div>
                      <div className="text-text-secondary">{f.brandName || "Generic"} · {f.dosageForm}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {f.erpProductId ? `Product #${f.erpProductId} / WH #${f.erpWarehouseId ?? "—"}` : "Not linked"}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold">{f.unitPrice}</td>
                    <td className="px-4 py-3 text-right text-xs">{f.reorderLevel} units / {f.nearExpiryDays}d</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "alerts" && alerts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-3">
            <div className="font-bold text-sm text-red-900 flex items-center gap-2">
              <ShieldAlert size={16} /> Expired Batches Blocked ({alerts.expiredCount})
            </div>
            {alerts.expiredAlerts.length === 0 ? (
              <p className="text-xs text-red-800/80">No expired batches detected in ERP stock.</p>
            ) : (
              alerts.expiredAlerts.map((a, i) => (
                <div key={i} className="text-xs bg-white rounded-lg p-2.5 border border-red-200">
                  <strong>{a.drugCode}</strong> {a.genericName} · Batch {a.batchNo} (Exp {a.expiryDate}) · Qty {a.quantity}
                </div>
              ))
            )}
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
            <div className="font-bold text-sm text-amber-900 flex items-center gap-2">
              <AlertTriangle size={16} /> Near-Expiry Batches ({alerts.nearExpiryCount})
            </div>
            {alerts.nearExpiryAlerts.length === 0 ? (
              <p className="text-xs text-amber-800/80">No batches expiring within threshold.</p>
            ) : (
              alerts.nearExpiryAlerts.map((a, i) => (
                <div key={i} className="text-xs bg-white rounded-lg p-2.5 border border-amber-200">
                  <strong>{a.drugCode}</strong> {a.genericName} · Batch {a.batchNo} (Exp {a.expiryDate}) · Qty {a.quantity}
                </div>
              ))
            )}
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 space-y-3">
            <div className="font-bold text-sm text-orange-900 flex items-center gap-2">
              <AlertTriangle size={16} /> Low-Stock Medicines ({alerts.lowStockCount})
            </div>
            {alerts.lowStockAlerts.length === 0 ? (
              <p className="text-xs text-orange-800/80">All ERP-linked medicines are above reorder level.</p>
            ) : (
              alerts.lowStockAlerts.map((a, i) => (
                <div key={i} className="text-xs bg-white rounded-lg p-2.5 border border-orange-200">
                  <strong>{a.drugCode}</strong> {a.genericName} · Avail {a.availableQty} / Reorder {a.reorderLevel}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
