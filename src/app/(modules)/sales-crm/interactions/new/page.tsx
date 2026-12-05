import { Suspense } from "react";
import InteractionsForm from "@/components/forms/sales-crm/InteractionsForm";

export default function InteractionsNewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading interaction form...</div>}>
      <InteractionsForm mode="create" id={null} />
    </Suspense>
  );
}
