"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2, Save, Settings2, Undo2 } from "lucide-react";
import type { MaintenanceScheduleFormData } from "@/types/service-crm/maintenance-schedule";
import { createMaintenanceSchedule, getMaintenanceScheduleById, updateMaintenanceSchedule } from "@/services/service-crm/maintenance-schedule-service";
import { fetchRegisteredProductOptions } from "@/services/service-crm/registered-product-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type MaintenanceFormProps = {
  mode?: "create" | "edit" | "view";
  id?: string | null;
};

export default function MaintenanceschedulesForm({
  mode = "create",
  id = null,
}: MaintenanceFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode !== "create";

  const [formData, setFormData] = useState({
    registeredProductId: "",
    scheduledDate: "",
    maintenanceType: "",
    status: "SCHEDULED",
    notes: "",
  });
  const [productOptions, setProductOptions] = useState<
    { value: string; label: string; }[]
  >([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchRegisteredProductOptions()
      .then((options) => {
        if (!cancelled) setProductOptions(options);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoadingOptions(false);
      });

    return () => {
      cancelled = true;
    };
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
        const record = await getMaintenanceScheduleById(id);

        if (!cancelled) {
          const prodId = record.registeredProductId ?? record.registeredProduct?.id;
          setFormData({
            registeredProductId:
              prodId == null ? "" : String(prodId),
            scheduledDate: record.scheduledDate || "",
            maintenanceType: record.maintenanceType || "",
            status: record.status || "SCHEDULED",
            notes: record.notes || "",
          });

          if (prodId != null) {
            const sn = record.registeredProduct?.serialNumber
              ? ` [SN: ${record.registeredProduct.serialNumber}]`
              : "";
            const pName =
              record.registeredProduct?.productName ||
              record.registeredProduct?.product?.name ||
              `Product #${prodId}`;
            const label = `${pName}${sn}`;
            setProductOptions((prev) => {
              if (prev.some((opt) => String(opt.value) === String(prodId))) {
                return prev;
              }
              return [{ value: String(prodId), label }, ...prev];
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load maintenance schedule.",
          );
        }
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }

    void loadRecord();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode]);

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSave = async () => {
    if (!formData.maintenanceType.trim()) {
      setError("Maintenance Type is required");
      return;
    }

    if (!formData.scheduledDate) {
      setError("Scheduled Date is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const prodId = formData.registeredProductId
        ? Number(formData.registeredProductId)
        : null;
      const payload: MaintenanceScheduleFormData = {
        registeredProductId: prodId,
        registeredProduct: prodId ? { id: prodId } : null,
        scheduledDate: formData.scheduledDate,
        maintenanceType: formData.maintenanceType,
        status: formData.status as MaintenanceScheduleFormData["status"],
        notes: formData.notes,
      };

      if (isEditMode && id) {
        await updateMaintenanceSchedule(id, payload);
      } else {
        await createMaintenanceSchedule(payload);
      }

      router.push("/service-crm/maintenanceschedules");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save maintenance schedule.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isViewMode ? "View Maintenance Schedule" : isEditMode
              ? "Edit Maintenance Schedule"
              : "Create Maintenance Schedule"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Maintenance Schedule
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/maintenanceschedules")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting || loadingRecord}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isSubmitting ? "Saving..." : isEditMode ? "Update now" : "Save now"}
          </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading maintenance schedule...
        </div>
      ) : (
        <fieldset disabled={isViewMode} className="min-w-0">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <CalendarClock size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Maintenance Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select the registered product, schedule date and maintenance scope.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Registered Product</label>
                  <SearchableSelect
                    name="registeredProductId"
                    value={formData.registeredProductId}
                    onChange={handleChange}
                    disabled={loadingOptions}
                    options={productOptions}
                    placeholder="Select a Product..."
                    className={inputClasses}
                  >
                    <option value="">Select a Product...</option>
                    {productOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>Scheduled Date</label>
                  <input
                    type="date"
                    name="scheduledDate"
                    value={formData.scheduledDate}
                    onChange={handleChange}
                    className={inputClasses}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Maintenance Type</label>
                  <input
                    type="text"
                    name="maintenanceType"
                    value={formData.maintenanceType}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="e.g. 10,000 Mile Service"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows={5}
                    className={inputClasses}
                    placeholder="Additional instructions..."
                  />
                </div>
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Schedule Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Track the execution status of this maintenance schedule.
              </p>

              <label className={labelClasses}>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </section>
          </aside>
        </div>
        </fieldset>
      )}
    </div>
  );
}
