import { Suspense } from "react";
import CostCenterForm from "@/components/forms/finance/CostCenterForm";

export default function NewCostCenterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading cost center form...</div>}>
      <CostCenterForm mode="create" />
    </Suspense>
  );
}
