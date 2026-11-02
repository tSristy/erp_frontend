"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, Save, Settings2, Undo2 } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import type { LoyaltyProfileFormData } from "@/types/sales-crm/loyalty";
import {
  createLoyaltyProfile,
  getLoyaltyProfileById,
  updateLoyaltyProfile,
} from "@/services/sales-crm/loyalty-service";
import { fetchBusinessPartnerOptions } from "@/services/inventory/business-partner-service";

const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses = "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

type LoyaltyFormProps = {
  mode?: "create" | "edit";
  id?: string | null;
};

export default function LoyaltyForm({
  mode = "create",
  id = null,
}: LoyaltyFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState({
    customerId: "",
    totalPointsEarned: "0",
    currentPointsBalance: "0",
    loyaltyTier: "BRONZE",
  });
  const [customerOptions, setCustomerOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [loading, setLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchBusinessPartnerOptions("CUSTOMER")
      .then((options) => {
        if (!cancelled) {
          setCustomerOptions(
            options.map((o) => ({ value: String(o.value), label: o.label })),
          );
        }
      })
      .catch(() => {});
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
        const record = await getLoyaltyProfileById(id);

        if (!cancelled) {
          setFormData({
            customerId:
              (record.customerId ?? record.customer?.id) == null
                ? ""
                : String(record.customerId ?? record.customer?.id),
            totalPointsEarned: String(record.totalPointsEarned ?? 0),
            currentPointsBalance: String(record.currentPointsBalance ?? 0),
            loyaltyTier: record.loyaltyTier || "BRONZE",
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load loyalty profile.",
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
    if (!formData.customerId) {
      setError("Customer ID is required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const payload: LoyaltyProfileFormData = {
        customerId: Number(formData.customerId),
        totalPointsEarned: Number(formData.totalPointsEarned),
        currentPointsBalance: Number(formData.currentPointsBalance),
        loyaltyTier: formData.loyaltyTier,
      };

      if (isEditMode && id) {
        await updateLoyaltyProfile(id, payload);
      } else {
        await createLoyaltyProfile(payload);
      }

      router.push("/sales-crm/loyalty");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to save loyalty profile.",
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
            {isEditMode ? "Edit Loyalty Profile" : "Create Loyalty Profile"}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Sales CRM · Loyalty Management
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/sales-crm/loyalty")}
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
          Loading loyalty profile...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
              <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <Award size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Loyalty Information
                  </h3>
                  <p className="text-xs text-slate-500">
                    Maintain the customer link and current points position.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className={labelClasses}>Customer *</label>
                  <SearchableSelect
                    name="customerId"
                    value={formData.customerId}
                    onChange={handleChange}
                    options={customerOptions}
                    placeholder="Select Customer..."
                    className={inputClasses}
                  >
                    <option value="">Select Customer...</option>
                    {customerOptions.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label} (#{c.value})
                      </option>
                    ))}
                  </SearchableSelect>
                </div>

                <div>
                  <label className={labelClasses}>Total Points Earned</label>
                  <input
                    type="number"
                    name="totalPointsEarned"
                    value={formData.totalPointsEarned}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className={labelClasses}>Current Points Balance</label>
                  <input
                    type="number"
                    name="currentPointsBalance"
                    value={formData.currentPointsBalance}
                    onChange={handleChange}
                    className={inputClasses}
                    placeholder="0"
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
                  Loyalty Setup
                </h3>
              </div>

              <p className="mb-5 text-xs leading-relaxed text-slate-500">
                Assign the customer&apos;s current loyalty tier.
              </p>

              <label className={labelClasses}>Tier</label>
              <select
                name="loyaltyTier"
                value={formData.loyaltyTier}
                onChange={handleChange}
                className={inputClasses}
              >
                <option value="BRONZE">Bronze</option>
                <option value="SILVER">Silver</option>
                <option value="GOLD">Gold</option>
              </select>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
