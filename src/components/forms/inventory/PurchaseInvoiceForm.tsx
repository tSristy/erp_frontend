"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { getPurchaseInvoiceById, createPurchaseInvoice } from "@/services/inventory/purchase-invoice-service";
import { Input } from "@/components/ui/Input";

export default function PurchaseInvoiceForm({ mode = "create", id }: { mode?: "create" | "edit" | "view"; id?: string | null }) {
  const router = useRouter();
  
  const [formData, setFormData] = useState<any>({});
  const [loading, setLoading] = useState(mode !== "create");

  useEffect(() => {
    if (mode !== "create" && id) {
      loadData();
    }
  }, [mode, id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getPurchaseInvoiceById(id as string);
      setFormData(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === "create") {
        await createPurchaseInvoice(formData);
      } else {
        // update logic
      }
      router.push(`/inventory/purchase-invoice`);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 p-10 font-sans">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => router.back()}
          className="mb-8 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={16} /> Back to Purchase Invoices
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {mode === "create" ? "Create" : mode === "edit" ? "Edit" : "View"} Purchase Invoice
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase tracking-wider text-slate-900">
              General Information
            </h2>
            
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Input
                label="Invoice No"
                value={formData.invoiceNo || ""}
                onChange={(e) => setFormData({ ...formData, invoiceNo: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Date"
                type="date"
                value={formData.invoiceDate || ""}
                onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Total Amount"
                type="number"
                value={formData.totalAmount || ""}
                onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Reference No"
                value={formData.referenceNo || ""}
                onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                disabled={mode === "view"}
              />
            </div>
          </div>

          {mode !== "view" && (
            <div className="flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Save size={16} /> Save
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
