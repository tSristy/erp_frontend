"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Settings2, Undo2, Wrench } from "lucide-react";
import type { ServiceRequestFormData } from "@/types/service-crm/service-request";
import type { RegisteredProductRecord } from "@/types/service-crm/registered-product";
import { createServiceRequest, getServiceRequestById, updateServiceRequest } from "@/services/service-crm/service-request-service";
import { fetchRegisteredProducts } from "@/services/service-crm/registered-product-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type ServiceRequestsFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function ServicerequestsForm({
  mode = "create",
  id = null,
}: ServiceRequestsFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    registeredProductId: "",
    customerId: "",
    issueDescription: "",
    priority: "MEDIUM",
    status: "OPEN",
    resolutionNotes: "",
    assignedTechnicianId: "",
  });
  const [customerOptions, setCustomerOptions] = useState<
    { value: string; label: string; }[]
  >([]);
  const [allRegisteredProducts, setAllRegisteredProducts] = useState<
    RegisteredProductRecord[]
  >([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        const [partners, products] = await Promise.all([
          fetchBusinessPartnerOptions(),
          fetchRegisteredProducts(),
        ]);

        if (!cancelled) {
          setCustomerOptions(partners);
          setAllRegisteredProducts(products);
        }
      } catch (err) {
        console.error("Failed to load service request options", err);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    void loadOptions();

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
        const record = await getServiceRequestById(id);

        if (!cancelled) {
          setFormData({
            registeredProductId:
              (record.registeredProductId ?? record.registeredProduct?.id) == null
                ? ""
                : String(
                  record.registeredProductId ?? record.registeredProduct?.id,
                ),
            customerId:
              (record.customerId ?? record.customer?.id) == null
                ? ""
                : String(record.customerId ?? record.customer?.id),
            issueDescription: record.issueDescription || "",
            priority: record.priority || "MEDIUM",
            status: record.status || "OPEN",
            resolutionNotes: record.resolutionNotes || "",
            assignedTechnicianId:
              record.assignedTechnicianId == null
                ? ""
                : String(record.assignedTechnicianId),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load service request.",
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

  const filteredProducts = useMemo(
    () =>
      formData.customerId
        ? allRegisteredProducts.filter(
          (product) =>
            String(product.customerId) === String(formData.customerId),
        )
        : allRegisteredProducts,
    [allRegisteredProducts, formData.customerId],
  );

  useEffect(() => {
    if (
      formData.customerId &&
      formData.registeredProductId &&
      !loadingRecord
    ) {
      const valid = filteredProducts.some(
        (product) =>
          String(product.id) === String(formData.registeredProductId),
      );

      if (!valid) {
        setFormData((previous) => ({
          ...previous,
          registeredProductId: "",
        }));
      }
    }
  }, [
    filteredProducts,
    formData.customerId,
    formData.registeredProductId,
    loadingRecord,
  ]);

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
    if (!formData.issueDescription.trim()) {
      setError("Issue Description is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: ServiceRequestFormData = {
        registeredProductId: formData.registeredProductId
          ? Number(formData.registeredProductId)
          : null,
        customerId: formData.customerId ? Number(formData.customerId) : null,
        issueDescription: formData.issueDescription,
        priority: formData.priority as ServiceRequestFormData["priority"],
        status: formData.status as ServiceRequestFormData["status"],
        resolutionNotes: formData.resolutionNotes,
        assignedTechnicianId: formData.assignedTechnicianId
          ? Number(formData.assignedTechnicianId)
          : null,
      };

      if (isEditMode && id) {
        await updateServiceRequest(id, payload);
      } else {
        await createServiceRequest(payload);
      }

      router.push("/service-crm/servicerequests");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save service request.",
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
            {isEditMode ? "Edit Service Request" : "Create Service Request"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Service Request
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/servicerequests")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            Discard
          </button>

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
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {loadingRecord ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading service request...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Wrench size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Service Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select the customer and registered product, then record the service issue.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Customer</label>
                  <SearchableSelect
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleChange}
                    disabled={loadingOptions}
                    className={inputClasses}
                  >
                    <option value="">Select Customer...</option>
                    {customerOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>Registered Product</label>
                  <SearchableSelect
                    name="registeredProductId"
                    value={formData.registeredProductId}
                    onChange={handleChange}
                    disabled={
                      loadingOptions ||
                      (!formData.customerId && allRegisteredProducts.length > 0)
                    }
                    className={inputClasses}
                  >
                    <option value="">Select Product...</option>
                    {filteredProducts.map((product) => (
                      <option key={product.id} value={String(product.id)}>
                        {product.serialNumber} (Product ID: {product.productId})
                      </option>
                    ))}
                  </SearchableSelect>

                  {!formData.customerId && (
                    <span className="mt-1 block text-[10px] text-slate-400">
                      Please select a customer first
                    </span>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Issue Description</label>
                  <textarea
                    name="issueDescription"
                    value={formData.issueDescription}
                    onChange={handleChange}
                    rows={4}
                    className={inputClasses}
                    placeholder="Describe the issue in detail..."
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Resolution Notes</label>
                  <textarea
                    name="resolutionNotes"
                    value={formData.resolutionNotes}
                    onChange={handleChange}
                    rows={4}
                    className={inputClasses}
                    placeholder="Notes on how the issue was resolved..."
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
                  Request Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Set priority, workflow status and technician assignment.
              </p>

              <div className="space-y-5">
                <div>
                  <label className={labelClasses}>Priority</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>

                <div>
                  <label className={labelClasses}>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className={inputClasses}
                  >
                    <option value="OPEN">Open</option>
                    <option value="DIAGNOSIS">Diagnosis</option>
                    <option value="PENDING_ESTIMATE">Pending Estimate</option>
                    <option value="WAITING_APPROVAL">Waiting Approval</option>
                    <option value="APPROVED">Approved</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_PARTS">Waiting Parts</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>

                <div>
                  <label className={labelClasses}>
                    Assigned Technician ID
                  </label>
                  <input
                    type="number"
                    name="assignedTechnicianId"
                    value={formData.assignedTechnicianId}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="Technician ID"
                  />
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
