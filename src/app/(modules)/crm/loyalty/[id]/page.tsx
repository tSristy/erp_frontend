"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Undo2, UserCircle2 } from "lucide-react";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import { getLoyaltyProfileById } from "@/services/sales-crm/loyalty-service";

export default function LoyaltyProfilePage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const [profile, setProfile] = useState<LoyaltyProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setProfile(null);
      setError("");
      setLoading(true);

      if (!id.trim()) {
        setError("Invalid loyalty profile ID.");
        setLoading(false);
        return;
      }

      try {
        const record = await getLoyaltyProfileById(id);
        if (!cancelled) setProfile(record);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load loyalty profile.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return <div className="py-20 px-10"><div className="h-2 w-full bg-slate-100"><div className="h-full bg-rose-400 animate-pulse w-1/3" /></div></div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-10">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
            <Undo2 size={16} /> Back
          </button>
        </div>
      </div>

      {error || !profile ? (
        <div role="alert" className="mx-auto max-w-5xl rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error || "Profile not found in the current API response."}
        </div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-8">
          {/* Profile Header */}
          <div className="rounded-3xl border border-rose-100 bg-white p-8 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center">
                <UserCircle2 size={48} />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{profile.customer?.name || "Loyalty Profile"}</h1>
                <p className="text-sm font-medium text-slate-500 mt-1">Customer ID: {profile.customerId ?? profile.customer?.id ?? "—"}</p>
              </div>
            </div>
            <div className="flex gap-12 text-right">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Current Balance</p>
                <p className="text-3xl font-black text-rose-600">{profile.currentPointsBalance}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Lifetime Earned</p>
                <p className="text-3xl font-black text-slate-700">{profile.totalPointsEarned}</p>
              </div>
            </div>
          </div>

          {/* Ledger History */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-8 py-5 border-b border-slate-200">
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-700">Points History</h3>
            </div>

            <div className="p-8 text-center text-sm font-medium text-slate-500">
              Points history is currently unavailable.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
