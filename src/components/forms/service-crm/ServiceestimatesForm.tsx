"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, FileText, Loader2, Plus, Save, Settings2, Trash2, Undo2 } from "lucide-react";
import type { ServiceEstimateDetailFormData, ServiceEstimateFormData } from "@/types/service-crm/service-estimate";
import { createServiceEstimate, getServiceEstimateById, updateServiceEstimate } from "@/services/service-crm/service-estimate-service";
import { fetchServiceRequestOptions } from "@/services/service-crm/service-request-service";
import { fetchProductOptions } from "@/services/inventory/product-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type ServiceEstimatesFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

type EstimateFormState = {
  serviceRequestId: string;
  status: string;
  details: ServiceEstimateDetailFormData[];
};

export default function ServiceestimatesForm({
  mode = "create",
  id = null,
}: ServiceEstimatesFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<EstimateFormState>({
    serviceRequestId: "",
    status: "DRAFT",
    details: [],
  });
  const [productOptions, setProductOptions] = useState<
    { value: string; label: string; }[]
  >([]);
  const [serviceRequestOptions, setServiceRequestOptions] = useState<
    { value: string; label: string; }[]
  >([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchProductOptions(), fetchServiceRequestOptions()])
      .then(([products, requests]) => {
        if (!cancelled) {
          setProductOptions(products);
          setServiceRequestOptions(requests);
        }
      })
      .catch((err) =>
        console.error("Failed to load service estimate options", err),
      )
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
        const record = await getServiceEstimateById(id);

        if (!cancelled) {
          setFormData({
            serviceRequestId:
              (record.serviceRequestId ?? record.serviceRequest?.id) == null
                ? ""
                : String(record.serviceRequestId ?? record.serviceRequest?.id),
            status: record.status || "DRAFT",
            details: Array.isArray(record.details)
              ? record.details.map((detail) => ({
                id: detail.id,
                productId: detail.productId ?? "",
                description: detail.description || "",
                quantity: detail.quantity ?? 1,
                unitPrice: detail.unitPrice ?? 0,
                lineTotal:
                  detail.lineTotal ??
                  Number(detail.quantity || 0) * Number(detail.unitPrice || 0),
                isPart: Boolean(detail.isPart),
              }))
              : [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load service estimate.",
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

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleAddRow = () => {
    setFormData((previous) => ({
      ...previous,
      details: [
        ...previous.details,
        {
          productId: "",
          description: "",
          quantity: 1,
          unitPrice: 0,
          lineTotal: 0,
          isPart: true,
        },
      ],
    }));
  };

  const handleRemoveRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      details: previous.details.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  const handleDetailChange = (
    index: number,
    field: keyof ServiceEstimateDetailFormData,
    value: string | number | boolean,
  ) => {
    setFormData((previous) => {
      const details = [...previous.details];
      const row = {
        ...details[index],
        [field]: value,
      } as ServiceEstimateDetailFormData;

      if (field === "quantity" || field === "unitPrice") {
        row.lineTotal =
          (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
      }

      if (field === "isPart" && !value) {
        row.productId = "";
      }

      details[index] = row;
      return { ...previous, details };
    });
  };

  const totalLaborAmount = formData.details
    .filter((detail) => !detail.isPart)
    .reduce((sum, detail) => sum + Number(detail.lineTotal || 0), 0);

  const totalPartsAmount = formData.details
    .filter((detail) => detail.isPart)
    .reduce((sum, detail) => sum + Number(detail.lineTotal || 0), 0);

  const handleSave = async () => {
    if (!formData.serviceRequestId) {
      setError("Service Request ID is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: ServiceEstimateFormData = {
        serviceRequestId: Number(formData.serviceRequestId),
        totalLaborAmount,
        totalPartsAmount,
        status: formData.status as ServiceEstimateFormData["status"],
        details: formData.details.map((detail) => ({
          ...detail,
          productId: detail.productId ? Number(detail.productId) : null,
        })),
      };

      if (isEditMode && id) {
        await updateServiceEstimate(id, payload);
      } else {
        await createServiceEstimate(payload);
      }

      router.push("/service-crm/serviceestimates");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save service estimate.",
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
            {isEditMode ? "Edit Service Estimate" : "Create Service Estimate"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Service CRM · Service Estimate
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/service-crm/serviceestimates")}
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
          Loading service estimate...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <FileText size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Estimate Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Link this estimate to the service request before adding labor or parts.
                  </p>
                </div>
              </div>

              <label className={labelClasses}>Service Request</label>
              <SearchableSelect
                name="serviceRequestId"
                value={formData.serviceRequestId}
                onChange={handleChange}
                disabled={loadingOptions}
                className={inputClasses}
              >
                <option value="">Select Service Request...</option>
                {serviceRequestOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SearchableSelect>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                    <Calculator size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                      Estimate Details
                    </h3>
                    <p className="text-xs text-slate-500">
                      Add part or labor lines; totals are calculated automatically.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddRow}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Add Row
                </button>
              </div>

              {formData.details.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center text-sm text-slate-400">
                  No details added yet. Add a row to start the estimate.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70">
                      <tr>
                        {[
                          "Type",
                          "Product / Part",
                          "Description",
                          "Qty",
                          "Unit Price",
                          "Total",
                          "",
                        ].map((label) => (
                          <th
                            key={label}
                            className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500"
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {formData.details.map((row, index) => (
                        <tr
                          key={row.id ?? index}
                          className="align-top hover:bg-slate-50/40"
                        >
                          <td className="px-4 py-3">
                            <select
                              value={row.isPart ? "true" : "false"}
                              onChange={(event) =>
                                handleDetailChange(
                                  index,
                                  "isPart",
                                  event.target.value === "true",
                                )
                              }
                              className={inputClasses}
                            >
                              <option value="true">Part</option>
                              <option value="false">Labor</option>
                            </select>
                          </td>

                          <td className="px-4 py-3">
                            <SearchableSelect
                              value={row.productId || ""}
                              onChange={(event) =>
                                handleDetailChange(
                                  index,
                                  "productId",
                                  event.target.value,
                                )
                              }
                              disabled={!row.isPart || loadingOptions}
                              className={inputClasses}
                            >
                              <option value="">
                                {row.isPart ? "Select Part..." : "N/A (Labor)"}
                              </option>
                              {productOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </SearchableSelect>
                          </td>

                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={row.description}
                              onChange={(event) =>
                                handleDetailChange(
                                  index,
                                  "description",
                                  event.target.value,
                                )
                              }
                              className={inputClasses}
                              placeholder="Description..."
                            />
                          </td>

                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(event) =>
                                handleDetailChange(
                                  index,
                                  "quantity",
                                  event.target.value,
                                )
                              }
                              className={inputClasses}
                            />
                          </td>

                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={row.unitPrice}
                              onChange={(event) =>
                                handleDetailChange(
                                  index,
                                  "unitPrice",
                                  event.target.value,
                                )
                              }
                              className={inputClasses}
                            />
                          </td>

                          <td className="px-4 py-5 font-semibold tabular-nums text-slate-700">
                            {Number(row.lineTotal).toFixed(2)}
                          </td>

                          <td className="px-4 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(index)}
                              title="Delete row"
                              className="erp-delete-icon-button"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Estimate Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Set the estimate workflow status.
              </p>

              <label className={labelClasses}>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="DRAFT">Draft</option>
                <option value="SENT">Sent</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Calculator size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Estimate Summary
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Calculated from the detail rows below.
              </p>

              <div className="space-y-3 text-sm">
                <SummaryRow
                  label="Total Labor"
                  value={totalLaborAmount.toFixed(2)}
                />
                <SummaryRow
                  label="Total Parts"
                  value={totalPartsAmount.toFixed(2)}
                />
                <div className="border-t border-slate-100 pt-3">
                  <SummaryRow
                    label="Grand Total"
                    value={(totalLaborAmount + totalPartsAmount).toFixed(2)}
                    strong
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

type SummaryRowProps = {
  label: string;
  value: string;
  strong?: boolean;
};

function SummaryRow({ label, value, strong = false }: SummaryRowProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={strong ? "font-bold text-slate-800" : "text-slate-500"}>
        {label}
      </span>
      <span
        className={
          strong
            ? "font-bold tabular-nums text-slate-900"
            : "font-semibold tabular-nums text-slate-700"
        }
      >
        {value}
      </span>
    </div>
  );
}
