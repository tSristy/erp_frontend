import { Suspense } from "react";
import ProfitCenterForm from "@/components/forms/finance/ProfitCenterForm";

export default function NewProfitCenterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading profit center form...</div>}>
      <ProfitCenterForm mode="create" />
    </Suspense>
  );
}
