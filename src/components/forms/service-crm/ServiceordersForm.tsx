"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Undo2, ClipboardList, CheckCircle, Wrench, Package, FileText } from "lucide-react";
import type { ServiceOrderFormData } from "@/types/service-crm/service-order";
import type { TechnicianStockBalanceItem } from "@/types/service-crm/technician-stock";
import { createServiceOrder, getServiceOrderById, updateServiceOrder, generateServiceOrderBill } from "@/services/service-crm/service-order-service";
import { fetchServiceRequestOptions } from "@/services/service-crm/service-request-service";
import { calculateTechnicianStockBalances } from "@/services/service-crm/technician-stock-service";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type Props = {
  mode?: "create" | "edit" | "view";
  id?: string | null;
};

export default function ServiceordersForm({ mode = "create", id = null }: Props) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode !== "create";

  const [formData, setFormData] = useState<ServiceOrderFormData>({
    serviceRequestId: "",
    assignedTechnicianId: "",
    scheduledDate: "",
    scheduledTime: "",
    status: "OPEN",
    technicianNotes: "",
    qcStatus: "PENDING",
    qcNotes: "",
    qcInspectorId: "",
    serviceBay: "",
    odometerReading: "",
    salesInvoiceId: null,
    salesInvoiceNo: null,
  });

  const [requestOptions, setRequestOptions] = useState<{ value: string; label: string }[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<{ value: string; label: string; meta?: string }[]>([]);
  const [techBalances, setTechBalances] = useState<TechnicianStockBalanceItem[]>([]);
  const [orderNumber, setOrderNumber] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingBill, setIsGeneratingBill] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const [reqs, emps, ledger] = await Promise.all([
          fetchServiceRequestOptions().catch(() => []),
          fetchEmployeeOptions().catch(() => []),
          calculateTechnicianStockBalances().catch(() => ({ balances: [], movements: [] })),
        ]);
        if (!cancelled) {
          setRequestOptions(reqs);
          setEmployeeOptions(emps);
          setTechBalances(ledger.balances);
        }
      } catch (err) {
        console.error("Failed to load options", err);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }
    void loadOptions();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode || !id) {
        setLoadingRecord(false);
        return;
      }
      try {
        setLoadingRecord(true);
        const record = await getServiceOrderById(id);
        if (!cancelled) {
          setOrderNumber(record.orderNumber || "");
          setFormData({
            serviceRequestId: record.serviceRequestId ? String(record.serviceRequestId) : "",
            assignedTechnicianId: record.assignedTechnicianId ? String(record.assignedTechnicianId) : "",
            scheduledDate: record.scheduledDate || "",
            scheduledTime: record.scheduledTime || "",
            status: record.status || "OPEN",
            technicianNotes: record.technicianNotes || "",
            qcStatus: record.qcStatus || "PENDING",
            qcNotes: record.qcNotes || "",
            qcInspectorId: record.qcInspectorId ? String(record.qcInspectorId) : "",
            serviceBay: record.serviceBay || "",
            odometerReading: record.odometerReading != null ? String(record.odometerReading) : "",
            salesInvoiceId: record.salesInvoiceId ?? null,
            salesInvoiceNo: record.salesInvoiceNo ?? null,
          });
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load service order.");
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async () => {
    if (isViewMode) return;

    if (!formData.serviceRequestId) {
      setError("Service Request is required");
      return;
    }

    if (formData.status === "RESOLVED" && formData.qcStatus !== "PASSED") {
      setError("Service Order cannot be marked as Resolved until Quality Control (QC) status is Passed.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: ServiceOrderFormData = {
        ...formData,
        serviceRequestId: Number(formData.serviceRequestId),
        assignedTechnicianId: formData.assignedTechnicianId ? Number(formData.assignedTechnicianId) : null,
        qcInspectorId: formData.qcInspectorId ? Number(formData.qcInspectorId) : null,
        serviceBay: formData.serviceBay || null,
        odometerReading: formData.odometerReading !== "" && formData.odometerReading != null ? Number(formData.odometerReading) : null,
      };

      if (isEditMode && id) {
        await updateServiceOrder(id, payload);
      } else {
        await createServiceOrder(payload);
      }
      router.push("/service-crm/serviceorders");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to save service order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateBill = async () => {
    if (!id) return;
    setIsGeneratingBill(true);
    setError("");
    try {
      const invoice = await generateServiceOrderBill(id);
      if (invoice?.id) {
        router.push(`/sales/sales-invoice/${invoice.id}?mode=edit`);
      } else {
        router.push("/sales/sales-invoice");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate customer bill.");
    } finally {
      setIsGeneratingBill(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-slate-50/80 py-10 backdrop-blur-md">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isViewMode ? "View Service Order" : isEditMode ? `Edit Service Order ${orderNumber ? `(${orderNumber})` : ""}` : "Create Service Order"}
          </h1>
          <p className="text-xs font-medium text-slate-500">Service CRM · Execution & Dispatch</p>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.push("/service-crm/serviceorders")} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-200">
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {id && (
            formData.salesInvoiceId ? (
              <button
                type="button"
                onClick={() => router.push(`/sales/sales-invoice/${formData.salesInvoiceId}?mode=edit`)}
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-2 text-xs font-bold uppercase text-emerald-700 hover:bg-emerald-100"
              >
                <FileText size={16} />
                View Bill ({formData.salesInvoiceNo || `#${formData.salesInvoiceId}`})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleGenerateBill()}
                disabled={isGeneratingBill || loadingRecord}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white hover:bg-emerald-700 disabled:opacity-70"
              >
                {isGeneratingBill ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
                {isGeneratingBill ? "Generating Bill..." : "Generate Customer Bill"}
              </button>
            )
          )}
          {!isViewMode && (
          <button type="button" onClick={() => void handleSave()} disabled={isSubmitting || loadingRecord} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-70">
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isSubmitting ? "Saving..." : isEditMode ? "Update now" : "Save now"}
          </button>
          )}
        </div>
      </div>

      {error && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">Loading service order...</div>
      ) : (
        <fieldset disabled={isViewMode} className="min-w-0">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><ClipboardList size={18} /></div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Dispatch Details</h3>
                  <p className="text-xs text-slate-500">Link the ticket and schedule the technician.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
                <div className="col-span-2">
                  <label className={labelClasses}>Service Request (Parent Ticket) *</label>
                  <SearchableSelect
                    placeholder="Select Service Request..."
                    options={requestOptions}
                    value={formData.serviceRequestId ? String(formData.serviceRequestId) : ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, serviceRequestId: e.target.value }))}
                    disabled={loadingOptions || isSubmitting}
                  />
                </div>
                <div>
                  <label className={labelClasses}>Assigned Technician</label>
                  <SearchableSelect
                    placeholder="Select Technician..."
                    options={employeeOptions}
                    value={formData.assignedTechnicianId ? String(formData.assignedTechnicianId) : ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, assignedTechnicianId: e.target.value }))}
                    disabled={loadingOptions || isSubmitting}
                  />
                  <p className="mt-1.5 ml-1 text-[10px] text-slate-400">
                    Technician from employee directory.
                  </p>
                </div>
                <div>
                  <label className={labelClasses}>Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className={inputClasses}>
                    <option value="OPEN">Open</option>
                    <option value="DIAGNOSED">Diagnosed</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_PARTS">Waiting Parts</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>Scheduled Date</label>
                  <input type="date" name="scheduledDate" value={String(formData.scheduledDate)} onChange={handleChange} className={inputClasses} />
                </div>
                <div>
                  <label className={labelClasses}>Scheduled Time</label>
                  <input type="time" name="scheduledTime" value={String(formData.scheduledTime)} onChange={handleChange} className={inputClasses} />
                </div>
                <div>
                  <label className={labelClasses}>Workshop Bay / Lift</label>
                  <input type="text" name="serviceBay" value={String(formData.serviceBay || "")} onChange={handleChange} className={inputClasses} placeholder="e.g. Bay 1, Lift B2" />
                </div>
                <div>
                  <label className={labelClasses}>Odometer Reading (km)</label>
                  <input type="number" name="odometerReading" value={String(formData.odometerReading ?? "")} onChange={handleChange} className={inputClasses} placeholder="e.g. 45200" />
                </div>
              </div>
              <div className="col-span-2">
                <label className={labelClasses}>Technician Notes</label>
                <textarea name="technicianNotes" value={formData.technicianNotes} onChange={handleChange} rows={4} className={inputClasses} placeholder="Notes from the technician after execution..." />
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-500" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Quality Control (QC)</h3>
              </div>
              <p className="mb-5 text-xs leading-relaxed text-slate-500">Record final QC inspection before delivery.</p>
              
              <div className="space-y-5">
                {orderNumber && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Order Number</span>
                    <p className="mt-1 text-xs font-semibold text-slate-700">{orderNumber}</p>
                  </div>
                )}
                <div>
                  <label className={labelClasses}>QC Status</label>
                  <select name="qcStatus" value={formData.qcStatus} onChange={handleChange} className={inputClasses}>
                    <option value="PENDING">Pending</option>
                    <option value="PASSED">Passed</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
                <div>
                  <label className={labelClasses}>QC Inspector</label>
                  <SearchableSelect
                    placeholder="Select QC Inspector..."
                    options={employeeOptions}
                    value={formData.qcInspectorId ? String(formData.qcInspectorId) : ""}
                    onChange={(e) => setFormData((prev) => ({ ...prev, qcInspectorId: e.target.value }))}
                    disabled={loadingOptions || isSubmitting}
                  />
                  <p className="mt-1.5 ml-1 text-[10px] text-slate-400">
                    Quality inspector from employee directory.
                  </p>
                </div>
                <div>
                  <label className={labelClasses}>QC Notes</label>
                  <textarea name="qcNotes" value={formData.qcNotes} onChange={handleChange} rows={4} className={inputClasses} placeholder="Inspection remarks..." />
                </div>
              </div>
            </section>

            {/* Technician Spare Parts Kit Section */}
            <section className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/60 to-white p-6 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wrench size={18} className="text-accent-blue" />
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Technician Spare Parts Kit
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/service-crm/technician-stock")}
                  className="text-[11px] font-bold text-accent-blue hover:underline"
                >
                  Sub-Ledger →
                </button>
              </div>
              <p className="mb-4 text-xs text-slate-500">
                Spare parts currently carried by the assigned technician.
              </p>

              {!formData.assignedTechnicianId ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white/80 p-4 text-center text-xs text-slate-500">
                  Assign a technician above to inspect their in-hand spare parts kit.
                </div>
              ) : (
                (() => {
                  const items = techBalances.filter(
                    (b) =>
                      String(b.technicianId) === String(formData.assignedTechnicianId) &&
                      b.inHandQuantity > 0
                  );
                  return (
                    <div className="space-y-3">
                      {items.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-blue-200 bg-white/80 p-4 text-center">
                          <Package className="mx-auto mb-1 h-5 w-5 text-slate-400" />
                          <p className="text-xs font-medium text-slate-600">
                            No spare parts currently in hand for this technician.
                          </p>
                        </div>
                      ) : (
                        <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                          {items.map((item) => (
                            <div
                              key={`${item.productId}-${item.variantId || "base"}`}
                              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-800">
                                  {item.productName}
                                </p>
                                {item.variantLabel && item.variantLabel !== "Standard" && (
                                  <p className="truncate text-[10px] text-slate-500">
                                    {item.variantLabel}
                                  </p>
                                )}
                              </div>
                              <span className="ml-2 shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                {item.inHandQuantity} in hand
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-col gap-2 pt-2">
                        {id && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/service-crm/servicepartsrequisitions/new?serviceOrderId=${encodeURIComponent(
                                  String(id)
                                )}&requestedById=${encodeURIComponent(
                                  String(formData.assignedTechnicianId)
                                )}`
                              )
                            }
                            className="w-full rounded-xl bg-accent-blue px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700"
                          >
                            Consume / Request Parts for This Job
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/service-crm/technician-stock/new?type=KIT_ISSUE&technicianId=${encodeURIComponent(
                                String(formData.assignedTechnicianId)
                              )}`
                            )
                          }
                          className="w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-accent-blue transition-colors hover:bg-blue-50"
                        >
                          + Issue / Replenish Technician Kit
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}
            </section>
          </aside>
        </div>
        </fieldset>
      )}
    </div>
  );
}
