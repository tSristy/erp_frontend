"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, Plus, Trash2 } from "lucide-react";
import { createServiceEstimate, updateServiceEstimate, ServiceEstimateDetailFormData, fetchServiceRequestOptions } from "@/services/crm/service-crm-service";
import { fetchProductOptions } from "@/services/inventory/product-service";

export default function ManageServiceestimatesPage(props: { mode?: string, id?: string | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode");
  const mode = searchMode || props.mode || "create";
  
  const effectiveId = (props.id === "manage" || props.id === "new") ? null : props.id;

  const [formData, setFormData] = useState({
    serviceRequestId: "",
    status: "DRAFT",
    details: [] as ServiceEstimateDetailFormData[]
  });
  
  const [productOptions, setProductOptions] = useState<{value: string, label: string}[]>([]);
  const [serviceRequestOptions, setServiceRequestOptions] = useState<{value: string, label: string}[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchProductOptions(),
      fetchServiceRequestOptions()
    ])
      .then(([products, requests]) => {
        setProductOptions(products);
        setServiceRequestOptions(requests);
      })
      .catch(console.error)
      .finally(() => setLoadingOptions(false));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddRow = () => {
    setFormData({
      ...formData,
      details: [
        ...formData.details,
        {
          productId: "",
          description: "",
          quantity: 1,
          unitPrice: 0,
          lineTotal: 0,
          isPart: true
        }
      ]
    });
  };

  const handleRemoveRow = (index: number) => {
    const newDetails = [...formData.details];
    newDetails.splice(index, 1);
    setFormData({ ...formData, details: newDetails });
  };

  const handleDetailChange = (index: number, field: keyof ServiceEstimateDetailFormData, value: any) => {
    const newDetails = [...formData.details];
    const row: any = { ...newDetails[index], [field]: value };
    
    // Auto calculate line total if qty or price changes
    if (field === 'quantity' || field === 'unitPrice') {
      row.lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
    }
    // If switching type, reset product
    if (field === 'isPart' && !value) {
      row.productId = "";
    }
    
    newDetails[index] = row;
    setFormData({ ...formData, details: newDetails });
  };

  const totalLaborAmount = formData.details.filter(d => !d.isPart).reduce((sum, d) => sum + Number(d.lineTotal || 0), 0);
  const totalPartsAmount = formData.details.filter(d => d.isPart).reduce((sum, d) => sum + Number(d.lineTotal || 0), 0);

  const handleSave = async () => {
    if (!formData.serviceRequestId) {
      setError("Service Request ID is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: any = {
        ...formData,
        serviceRequestId: parseInt(formData.serviceRequestId),
        totalLaborAmount,
        totalPartsAmount,
        details: formData.details.map(d => ({
          ...d,
          productId: d.productId ? parseInt(String(d.productId)) : null
        }))
      };

      if (mode === "edit" && effectiveId) {
        await updateServiceEstimate(effectiveId, payload);
      } else {
        await createServiceEstimate(payload);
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
      <div className="mx-auto max-w-5xl rounded-2xl bg-white p-8 shadow-sm border border-slate-100">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="rounded-full p-2 hover:bg-slate-100 text-slate-500 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === "create" ? "Create Service Estimate" : "Edit Service Estimate"}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Service Request</label>
            <select
              name="serviceRequestId"
              value={formData.serviceRequestId}
              onChange={handleChange}
              disabled={loadingOptions}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="">Select Service Request...</option>
              {serviceRequestOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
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
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Estimate Details</h2>
            <button 
              onClick={handleAddRow}
              className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <Plus size={16} /> Add Row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Type</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs w-1/4">Product / Part</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs w-1/3">Description</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Qty</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Unit Price</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Total</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {formData.details.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No details added yet. Click "Add Row" to start estimating.
                    </td>
                  </tr>
                ) : formData.details.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <select 
                        value={row.isPart ? "true" : "false"}
                        onChange={(e) => handleDetailChange(idx, 'isPart', e.target.value === "true")}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                      >
                        <option value="true">Part</option>
                        <option value="false">Labor</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={row.productId || ""}
                        onChange={(e) => handleDetailChange(idx, 'productId', e.target.value)}
                        disabled={!row.isPart || loadingOptions}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 disabled:opacity-50"
                      >
                        <option value="">{row.isPart ? "Select Part..." : "N/A (Labor)"}</option>
                        {productOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={row.description}
                        onChange={(e) => handleDetailChange(idx, 'description', e.target.value)}
                        placeholder="Description..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => handleDetailChange(idx, 'quantity', e.target.value)}
                        className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.unitPrice}
                        onChange={(e) => handleDetailChange(idx, 'unitPrice', e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                      />
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-700">
                      ${Number(row.lineTotal).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <button 
                        onClick={() => handleRemoveRow(idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-slate-100">
          <div className="w-64 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-500">Total Labor:</span>
              <span className="font-bold text-slate-700">${totalLaborAmount.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-500">Total Parts:</span>
              <span className="font-bold text-slate-700">${totalPartsAmount.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-base">
              <span className="font-bold text-slate-900">Grand Total:</span>
              <span className="font-black text-indigo-600">${(totalLaborAmount + totalPartsAmount).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
