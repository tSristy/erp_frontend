"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { createInteraction, updateInteraction } from "@/services/crm/crm-service";

export default function InteractionsForm(props: { mode?: string, id?: string | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode");
  const mode = searchMode || props.mode || "create";
  
  const effectiveId = (props.id === "manage" || props.id === "new") ? null : props.id;

  const [formData, setFormData] = useState({
    opportunityId: "",
    leadId: "",
    interactionDate: new Date().toISOString().slice(0, 16),
    type: "CALL",
    notes: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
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
      const payload = {
        ...formData,
        leadId: formData.leadId ? parseInt(formData.leadId) : null,
        opportunityId: formData.opportunityId ? parseInt(formData.opportunityId) : null,
      };

      if (mode === "edit" && effectiveId) {
        await updateInteraction(effectiveId, payload);
      } else {
        await createInteraction(payload);
      }
      
      router.back();
    } catch (err) {
      console.error(err);
      setError("Failed to save. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm border border-slate-100">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="rounded-full p-2 hover:bg-slate-100 text-slate-500 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === "create" ? "Log New Interaction" : "Edit Interaction"}
            </h1>
          </div>
          <button
            onClick={handleSave}
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-indigo-700 shadow-md shadow-indigo-600/10 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Lead ID</label>
            <input
              type="number"
              name="leadId"
              value={formData.leadId}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Lead ID"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Opportunity ID</label>
            <input
              type="number"
              name="opportunityId"
              value={formData.opportunityId}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Opportunity ID"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Date & Time</label>
            <input
              type="datetime-local"
              name="interactionDate"
              value={formData.interactionDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Type</label>
            <select 
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="CALL">Call</option>
              <option value="EMAIL">Email</option>
              <option value="MEETING">Meeting</option>
              <option value="NOTE">Note</option>
            </select>
          </div>
          
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Notes / Details</label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={5}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="What was discussed..."
            ></textarea>
          </div>
        </div>
      </div>
    </div>
  );
}
