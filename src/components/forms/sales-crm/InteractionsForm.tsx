"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Loader2,
  MessageSquareText,
  Save,
  Settings2,
  Undo2,
} from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import type { InteractionFormData } from "@/types/sales-crm/interaction";
import {
  createInteraction,
  getInteractionById,
  updateInteraction,
} from "@/services/sales-crm/interaction-service";
import { fetchLeadOptions } from "@/services/sales-crm/lead-service";
import { fetchOpportunityOptions } from "@/services/sales-crm/opportunity-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type InteractionsFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function InteractionsForm({
  mode = "create",
  id = null,
}: InteractionsFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    opportunityId: searchParams.get("opportunityId") || "",
    leadId: searchParams.get("leadId") || "",
    interactionDate: new Date().toISOString().slice(0, 16),
    type: "CALL",
    notes: "",
  });
  const [leadOptions, setLeadOptions] = useState<{ value: string; label: string }[]>([]);
  const [opportunityOptions, setOpportunityOptions] = useState<
    { value: string; label: string; leadId?: string }[]
  >([]);
  const [loading, setLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchLeadOptions().catch(() => []),
      fetchOpportunityOptions().catch(() => []),
    ]).then(([leads, opportunities]) => {
      if (cancelled) return;
      setLeadOptions(leads);
      setOpportunityOptions(opportunities);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode || !id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const record = await getInteractionById(id);

        if (!cancelled) {
          setFormData({
            opportunityId:
              (record.opportunityId ?? record.opportunity?.id) == null
                ? ""
                : String(record.opportunityId ?? record.opportunity?.id),
            leadId:
              (record.leadId ?? record.lead?.id) == null
                ? ""
                : String(record.leadId ?? record.lead?.id),
            interactionDate: record.interactionDate
              ? record.interactionDate.slice(0, 16)
              : "",
            type: record.type || "CALL",
            notes: record.notes || "",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load interaction.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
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
    if (!formData.notes.trim()) {
      setError("Notes are required");
      return;
    }

    if (!formData.leadId && !formData.opportunityId) {
      setError("Must attach to either a Lead or an Opportunity");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: InteractionFormData = {
        ...formData,
        leadId: formData.leadId ? Number(formData.leadId) : null,
        opportunityId: formData.opportunityId
          ? Number(formData.opportunityId)
          : null,
      };

      if (isEditMode && id) {
        await updateInteraction(id, payload);
      } else {
        await createInteraction(payload);
      }

      router.push("/sales-crm/interactions");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save interaction.",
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
            {isEditMode ? "Edit Interaction" : "Log New Interaction"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Sales CRM · Customer Interaction
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/sales-crm/interactions")}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            Discard
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isSubmitting || loading}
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

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading interaction...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <MessageSquareText size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Interaction Details
                  </h3>
                  <p className="text-xs text-slate-500">
                    Link the activity to a lead or opportunity and record what happened.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className={labelClasses}>Lead</label>
                  <SearchableSelect
                    name="leadId"
                    options={[
                      { value: "", label: "— Select Lead —" },
                      ...leadOptions,
                    ]}
                    value={formData.leadId}
                    onChange={(event) =>
                      setFormData((prev) => ({
                        ...prev,
                        leadId: event.target.value,
                      }))
                    }
                    placeholder="Select lead..."
                    className={inputClasses}
                  />
                </div>
                <div>
                  <label className={labelClasses}>Opportunity</label>
                  <SearchableSelect
                    name="opportunityId"
                    options={[
                      { value: "", label: "— Select Opportunity —" },
                      ...opportunityOptions,
                    ]}
                    value={formData.opportunityId}
                    onChange={(event) => {
                      const val = event.target.value;
                      const matched = opportunityOptions.find((o) => o.value === val);
                      setFormData((prev) => ({
                        ...prev,
                        opportunityId: val,
                        leadId: !prev.leadId && matched?.leadId ? matched.leadId : prev.leadId,
                      }));
                    }}
                    placeholder="Select opportunity..."
                    className={inputClasses}
                  />
                </div>

                <div className="md:col-span-2">
                  <Field
                    label="Date & Time"
                    name="interactionDate"
                    type="datetime-local"
                    value={formData.interactionDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClasses}>Notes / Details</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows={6}
                    className={inputClasses}
                    placeholder="What was discussed..."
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
                  Interaction Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Classify how this customer interaction took place.
              </p>

              <label className={labelClasses}>Type</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="CALL">Call</option>
                <option value="EMAIL">Email</option>
                <option value="MEETING">Meeting</option>
                <option value="NOTE">Note</option>
              </select>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
};

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
}: FieldProps) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClasses}
      />
    </div>
  );
}
