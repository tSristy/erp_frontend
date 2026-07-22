"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { getLetterOfCreditById, createLetterOfCredit } from "@/services/inventory/letter-of-credit-service";
import { Input } from "@/components/ui/Input";

export default function LetterOfCreditForm({ mode = "create", id }: { mode?: "create" | "edit" | "view"; id?: string | null }) {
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
      const data = await getLetterOfCreditById(id as string);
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
        await createLetterOfCredit(formData);
      } else {
        // update logic
      }
      router.push(`/inventory/letter-of-credit`);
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
          <ArrowLeft size={16} /> Back to Letters of Credit
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {mode === "create" ? "Create" : mode === "edit" ? "Edit" : "View"} Letter of Credit
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase tracking-wider text-slate-900">
              General Information
            </h2>
            
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Input
                label="LC Number"
                value={formData.lcNumber || ""}
                onChange={(e) => setFormData({ ...formData, lcNumber: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="LC Date"
                type="date"
                value={formData.lcDate || ""}
                onChange={(e) => setFormData({ ...formData, lcDate: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="LC Value"
                type="number"
                value={formData.lcValue || ""}
                onChange={(e) => setFormData({ ...formData, lcValue: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Issuing Bank"
                value={formData.issuingBank || ""}
                onChange={(e) => setFormData({ ...formData, issuingBank: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Port of Loading"
                value={formData.portOfLoading || ""}
                onChange={(e) => setFormData({ ...formData, portOfLoading: e.target.value })}
                disabled={mode === "view"}
              />
              <Input
                label="Port of Discharge"
                value={formData.portOfDischarge || ""}
                onChange={(e) => setFormData({ ...formData, portOfDischarge: e.target.value })}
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
