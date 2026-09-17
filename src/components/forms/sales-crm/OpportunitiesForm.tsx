"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Settings2, Target, Undo2 } from "lucide-react";
import type { OpportunityFormData } from "@/types/sales-crm/opportunity";
import {
  createOpportunity,
  getOpportunityById,
  updateOpportunity,
} from "@/services/sales-crm/opportunity-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type OpportunitiesFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function OpportunitiesForm({
  mode = "create",
  id = null,
}: OpportunitiesFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    name: "",
    leadId: "",
    customerId: "",
    amount: "",
    expectedCloseDate: "",
    stage: "PROSPECTING",
  });
  const [loading, setLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode || !id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const record = await getOpportunityById(id);

        if (!cancelled) {
          setFormData({
            name: record.name || "",
            leadId:
              (record.leadId ?? record.lead?.id) == null
                ? ""
                : String(record.leadId ?? record.lead?.id),
            customerId:
              (record.customerId ?? record.customer?.id) == null
                ? ""
                : String(record.customerId ?? record.customer?.id),
            amount: record.amount == null ? "" : String(record.amount),
            expectedCloseDate: record.expectedCloseDate || "",
            stage: record.stage || "PROSPECTING",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load opportunity.",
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
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      setError("Opportunity Name is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: OpportunityFormData = {
        ...formData,
        leadId: formData.leadId ? Number(formData.leadId) : null,
        customerId: formData.customerId ? Number(formData.customerId) : null,
      };

      if (isEditMode && id) {
        await updateOpportunity(id, payload);
      } else {
        await createOpportunity(payload);
      }

      router.push("/sales-crm/opportunities");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save opportunity.",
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
            {isEditMode ? "Edit Opportunity" : "Create New Opportunity"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Sales CRM · Opportunity Management
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/sales-crm/opportunities")}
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
          Loading opportunity...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Target size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Opportunity Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Define the opportunity, related records, value and expected close date.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Field
                    label="Opportunity Name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. 500 Licenses for Acme Corp"
                  />
                </div>

                <Field
                  label="Lead ID (Optional)"
                  name="leadId"
                  type="number"
                  value={formData.leadId}
                  onChange={handleChange}
                  placeholder="Lead ID"
                />
                <Field
                  label="Customer ID (Optional)"
                  name="customerId"
                  type="number"
                  value={formData.customerId}
                  onChange={handleChange}
                  placeholder="Customer ID"
                />
                <Field
                  label="Expected Amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="0.00"
                />
                <Field
                  label="Expected Close Date"
                  name="expectedCloseDate"
                  type="date"
                  value={formData.expectedCloseDate}
                  onChange={handleChange}
                />
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Opportunity Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Track the current stage in the sales pipeline.
              </p>

              <label className={labelClasses}>Stage</label>
              <select
                name="stage"
                value={formData.stage}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="PROSPECTING">Prospecting</option>
                <option value="QUALIFICATION">Qualification</option>
                <option value="PROPOSAL">Proposal</option>
                <option value="NEGOTIATION">Negotiation</option>
                <option value="CLOSED_WON">Closed Won</option>
                <option value="CLOSED_LOST">Closed Lost</option>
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
  step?: string;
};

function Field({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  step,
}: FieldProps) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <input
        type={type}
        step={step}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClasses}
      />
    </div>
  );
}
