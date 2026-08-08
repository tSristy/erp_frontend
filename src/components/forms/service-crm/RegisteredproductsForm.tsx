"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { createRegisteredProduct, updateRegisteredProduct } from "@/services/crm/service-crm-service";
import { fetchProductOptions } from "@/services/inventory/product-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

export default function ManageRegisteredproductsPage(props: { mode?: string, id?: string | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode");
  const mode = searchMode || props.mode || "create";
  
  const effectiveId = (props.id === "manage" || props.id === "new") ? null : props.id;

  const [formData, setFormData] = useState({
    productId: "",
    customerId: "",
    serialNumber: "",
    purchaseDate: "",
    warrantyExpiryDate: "",
    status: "ACTIVE"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  const [productOptions, setProductOptions] = useState<{value: string, label: string}[]>([]);
  const [customerOptions, setCustomerOptions] = useState<{value: string, label: string}[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [products, partners] = await Promise.all([
          fetchProductOptions(),
          fetchBusinessPartnerOptions()
        ]);
        setProductOptions(products);
        // Assuming business partners can be customers
        setCustomerOptions(partners);
      } catch (err) {
        console.error("Failed to load options", err);
      } finally {
        setLoadingOptions(false);
      }
    };
    loadOptions();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!formData.serialNumber.trim()) {
      setError("Serial Number is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: any = {
        ...formData,
        productId: formData.productId ? parseInt(formData.productId) : null,
        customerId: formData.customerId ? parseInt(formData.customerId) : null,
      };

      if (mode === "edit" && effectiveId) {
        await updateRegisteredProduct(effectiveId, payload);
      } else {
        await createRegisteredProduct(payload);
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
              {mode === "create" ? "Register Product" : "Edit Registered Product"}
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
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Product</label>
            <select
              name="productId"
              value={formData.productId}
              onChange={handleChange}
              disabled={loadingOptions}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="">Select Product...</option>
              {productOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Serial Number / VIN</label>
            <input
              type="text"
              name="serialNumber"
              value={formData.serialNumber}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
              placeholder="Enter serial number..."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Purchase Date</label>
            <input
              type="date"
              name="purchaseDate"
              value={formData.purchaseDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Warranty Expiry Date</label>
            <input
              type="date"
              name="warrantyExpiryDate"
              value={formData.warrantyExpiryDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Status</label>
            <select 
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="REPLACED">Replaced</option>
              <option value="RETIRED">Retired</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
