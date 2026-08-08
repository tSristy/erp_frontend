"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { createServiceRequest, updateServiceRequest, fetchRegisteredProducts, RegisteredProductFormData } from "@/services/crm/service-crm-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

export default function ManageServicerequestsPage(props: { mode?: string, id?: string | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode");
  const mode = searchMode || props.mode || "create";
  
  const effectiveId = (props.id === "manage" || props.id === "new") ? null : props.id;

  const [formData, setFormData] = useState({
    registeredProductId: "",
    customerId: "",
    issueDescription: "",
    priority: "MEDIUM",
    status: "OPEN",
    resolutionNotes: "",
    assignedTechnicianId: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [customerOptions, setCustomerOptions] = useState<{value: string, label: string}[]>([]);
  const [allRegisteredProducts, setAllRegisteredProducts] = useState<RegisteredProductFormData[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [partners, products] = await Promise.all([
          fetchBusinessPartnerOptions(),
          fetchRegisteredProducts()
        ]);
        setCustomerOptions(partners);
        setAllRegisteredProducts(products);
      } catch (err) {
        console.error("Failed to load options", err);
      } finally {
        setLoadingOptions(false);
      }
    };
    loadOptions();
  }, []);

  // Filter products by selected customer
  const filteredProducts = formData.customerId 
    ? allRegisteredProducts.filter(p => String(p.customerId) === String(formData.customerId))
    : allRegisteredProducts;

  // When customer changes, clear registered product if it's no longer valid for the new customer
  useEffect(() => {
    if (formData.customerId && formData.registeredProductId) {
      const isValid = filteredProducts.some(p => String(p.id) === String(formData.registeredProductId));
      if (!isValid) {
        setFormData(prev => ({ ...prev, registeredProductId: "" }));
      }
    }
  }, [formData.customerId, filteredProducts, formData.registeredProductId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!formData.issueDescription.trim()) {
      setError("Issue Description is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: any = {
        ...formData,
        registeredProductId: formData.registeredProductId ? parseInt(formData.registeredProductId) : null,
        customerId: formData.customerId ? parseInt(formData.customerId) : null,
        assignedTechnicianId: formData.assignedTechnicianId ? parseInt(formData.assignedTechnicianId) : null,
      };

      if (mode === "edit" && effectiveId) {
        await updateServiceRequest(effectiveId, payload);
      } else {
        await createServiceRequest(payload);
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
              {mode === "create" ? "Create Service Request" : "Edit Service Request"}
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Customer</label>
            <select
              name="customerId"
              value={formData.customerId}
              onChange={handleChange}
              disabled={loadingOptions}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="">Select Customer...</option>
              {customerOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Registered Product</label>
            <select
              name="registeredProductId"
              value={formData.registeredProductId}
              onChange={handleChange}
              disabled={loadingOptions || (!formData.customerId && allRegisteredProducts.length > 0)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <option value="">Select Product...</option>
              {filteredProducts.map(p => (
                <option key={p.id} value={String(p.id)}>
                  {p.serialNumber} (Product ID: {p.productId})
                </option>
              ))}
            </select>
            {!formData.customerId && <span className="text-[10px] text-slate-400 mt-1 block">Please select a customer first</span>}
          </div>
          
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Issue Description</label>
            <textarea
              name="issueDescription"
              value={formData.issueDescription}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Describe the issue in detail..."
            ></textarea>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Priority</label>
            <select 
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
            <select 
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Assigned Technician ID</label>
            <input
              type="number"
              name="assignedTechnicianId"
              value={formData.assignedTechnicianId}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Technician ID"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Resolution Notes</label>
            <textarea
              name="resolutionNotes"
              value={formData.resolutionNotes}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Notes on how the issue was resolved..."
            ></textarea>
          </div>
        </div>
      </div>
    </div>
  );
}
