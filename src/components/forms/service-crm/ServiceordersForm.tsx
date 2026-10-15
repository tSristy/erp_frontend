"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Undo2, ClipboardList, CheckCircle } from "lucide-react";
import type { ServiceOrderFormData } from "@/types/service-crm/service-order";
import { createServiceOrder, getServiceOrderById, updateServiceOrder } from "@/services/service-crm/service-order-service";
import { fetchServiceRequestOptions } from "@/services/service-crm/service-request-service";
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
  });

  const [requestOptions, setRequestOptions] = useState<{ value: string; label: string }[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<{ value: string; label: string; meta?: string }[]>([]);
  const [orderNumber, setOrderNumber] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const [reqs, emps] = await Promise.all([
          fetchServiceRequestOptions().catch(() => []),
          fetchEmployeeOptions().catch(() => []),
        ]);
        if (!cancelled) {
          setRequestOptions(reqs);
          setEmployeeOptions(emps);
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
    setIsSubmitting(true);
    setError("");

    try {
      const payload: ServiceOrderFormData = {
        ...formData,
        serviceRequestId: Number(formData.serviceRequestId),
        assignedTechnicianId: formData.assignedTechnicianId ? Number(formData.assignedTechnicianId) : null,
        qcInspectorId: formData.qcInspectorId ? Number(formData.qcInspectorId) : null,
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
              </div>
              <div className="col-span-2">
                <label className={labelClasses}>Technician Notes</label>
                <textarea name="technicianNotes" value={formData.technicianNotes} onChange={handleChange} rows={4} className={inputClasses} placeholder="Notes from the technician after execution..." />
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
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
          </aside>
        </div>
        </fieldset>
      )}
    </div>
  );
}
