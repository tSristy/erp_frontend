"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Undo2, UserCircle2, ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { LoyaltyProfileFormData, LoyaltyLedgerFormData } from "@/services/crm/crm-service";
import { findLoyaltyProfile, findLoyaltyLedgers } from "@/services/crm/crm-service";

export default function LoyaltyProfilePage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);

  const [profile, setProfile] = useState<LoyaltyProfileFormData | null>(null);
  const [ledgers, setLedgers] = useState<LoyaltyLedgerFormData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setTimeout(() => {
      setProfile(findLoyaltyProfile(id) || null);
      setLedgers(findLoyaltyLedgers(id));
      setLoading(false);
    }, 500);
  }, [id]);

  if (loading) {
    return <div className="py-20 px-10"><div className="h-2 w-full bg-slate-100"><div className="h-full bg-rose-400 animate-pulse w-1/3" /></div></div>;
  }

  if (!profile) {
    return <div className="p-10 text-slate-500 font-medium">Profile not found.</div>;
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

      <div className="mx-auto max-w-5xl space-y-8">
        {/* Profile Header */}
        <div className="rounded-3xl border border-rose-100 bg-white p-8 shadow-sm flex items-center justify-between">
           <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center">
                 <UserCircle2 size={48} />
              </div>
              <div>
                 <h1 className="text-2xl font-black tracking-tight text-slate-900">{profile.customerName}</h1>
                 <p className="text-sm font-medium text-slate-500 mt-1">Customer ID: {profile.customerId}</p>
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
           
           <div className="divide-y divide-slate-100">
             {ledgers.length === 0 ? (
                <div className="p-8 text-center text-sm font-medium text-slate-400">No transaction history found.</div>
             ) : (
                ledgers.map(ledger => (
                  <div key={ledger.id} className="flex items-center justify-between px-8 py-5 hover:bg-slate-50 transition-colors">
                     <div className="flex items-center gap-4">
                        {ledger.transactionType === "EARNED" ? (
                          <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                             <ArrowDownRight size={20} />
                          </div>
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                             <ArrowUpRight size={20} />
                          </div>
                        )}
                        <div>
                           <p className="text-sm font-bold text-slate-900">
                             {ledger.transactionType === "EARNED" ? "Points Earned" : "Points Redeemed"}
                           </p>
                           <p className="text-xs text-slate-500 mt-0.5">Ref: {ledger.referenceTransactionNo} • {ledger.transactionDate}</p>
                        </div>
                     </div>
                     <div className={`text-lg font-black ${ledger.transactionType === "EARNED" ? "text-emerald-600" : "text-amber-600"}`}>
                        {ledger.transactionType === "EARNED" ? "+" : "-"}{ledger.points}
                     </div>
                  </div>
                ))
             )}
           </div>
        </div>
      </div>
    </div>
  );
}
