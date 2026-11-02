"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Contact, Loader2, MessageSquarePlus, Save, Settings2, Sparkles, Undo2 } from "lucide-react";
import type { LeadFormData } from "@/types/sales-crm/lead";
import {
  convertLead,
  createLead,
  getLeadById,
  updateLead,
} from "@/services/sales-crm/lead-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

const emptyForm: LeadFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  company: "",
  source: "",
  status: "NEW",
};

type LeadsFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function LeadsForm({
  mode = "create",
  id = null,
}: LeadsFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<LeadFormData>(emptyForm);
  const [loading, setLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadRecord() {
      if (!isEditMode || !id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const record = await getLeadById(id);

        if (!cancelled) {
          setFormData({
            firstName: record.firstName || "",
            lastName: record.lastName || "",
            email: record.email || "",
            phone: record.phone || "",
            company: record.company || "",
            source: record.source || "",
            status: record.status || "NEW",
            convertedCustomerId: record.convertedCustomerId ?? null,
            convertedOpportunityId: record.convertedOpportunityId ?? null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load lead.");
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
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setError("First Name and Last Name are required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      if (isEditMode && id) {
        await updateLead(id, formData);
      } else {
        await createLead(formData);
      }

      router.push("/sales-crm/leads");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to save lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConvertLead = async () => {
    if (!id) return;
    setIsConverting(true);
    setError("");
    setSuccessMsg("");
    try {
      await updateLead(id, formData);
      const converted = await convertLead(id);
      setFormData((prev) => ({
        ...prev,
        status: converted.status || "CONVERTED",
        convertedCustomerId: converted.convertedCustomerId ?? null,
        convertedOpportunityId: converted.convertedOpportunityId ?? null,
      }));
      setSuccessMsg(
        `Lead converted! Customer #${converted.convertedCustomerId} and Opportunity #${converted.convertedOpportunityId} are ready.`,
      );
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to convert lead.");
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {isEditMode ? "Edit Lead" : "Create New Lead"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Sales CRM · Lead Management
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isEditMode && id && (
            <button
              type="button"
              onClick={() => router.push(`/sales-crm/interactions/new?leadId=${id}`)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 transition-all hover:bg-slate-50"
            >
              <MessageSquarePlus size={15} />
              Log Interaction
            </button>
          )}

          {isEditMode && id && (!formData.convertedOpportunityId || formData.status !== "CONVERTED") && (
            <button
              type="button"
              onClick={() => void handleConvertLead()}
              disabled={isConverting || isSubmitting || loading}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isConverting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Sparkles size={16} />
              )}
              {isConverting ? "Converting..." : "Convert to Customer & Opportunity"}
            </button>
          )}

          <button
            type="button"
            onClick={() => router.push("/sales-crm/leads")}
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

      {successMsg && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600" />
            {successMsg}
          </span>
          {formData.convertedOpportunityId && (
            <button
              type="button"
              onClick={() =>
                router.push(`/sales-crm/opportunities/${formData.convertedOpportunityId}`)
              }
              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold uppercase text-white hover:bg-emerald-700"
            >
              Open Opportunity <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Loading lead...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Contact size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Lead Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Capture prospect identity, contact details and acquisition source.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Field
                  label="First Name"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="e.g. John"
                />
                <Field
                  label="Last Name"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="e.g. Doe"
                />
                <Field
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="john@example.com"
                />
                <Field
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+880..."
                />
                <Field
                  label="Company"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Company Name"
                />
                <Field
                  label="Source"
                  name="source"
                  value={formData.source}
                  onChange={handleChange}
                  placeholder="e.g. Website, Referral"
                />
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4">
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
              <div className="mb-3 flex items-center gap-2">
                <Settings2 size={18} className="text-accent-blue" />
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Lead Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Control the current lifecycle status of this lead.
              </p>

              <label className={labelClasses}>Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="UNQUALIFIED">Unqualified</option>
                <option value="CONVERTED">Converted</option>
              </select>

              {formData.convertedOpportunityId && (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs space-y-2">
                  <p className="font-bold uppercase tracking-wider text-emerald-800">
                    Converted Pipeline Links
                  </p>
                  <div className="flex justify-between text-slate-700">
                    <span>Customer ID:</span>
                    <span className="font-bold">#{formData.convertedCustomerId || "—"}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Opportunity ID:</span>
                    <span className="font-bold">#{formData.convertedOpportunityId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/sales-crm/opportunities/${formData.convertedOpportunityId}`)
                    }
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-emerald-700"
                  >
                    Go to Opportunity <ArrowRight size={14} />
                  </button>
                </div>
              )}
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
