import { Suspense } from "react";
import SalesQuotationForm from "@/components/forms/sales/SalesQuotationForm";

export default function SalesQuotationNewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading sales quotation form...</div>}>
      <SalesQuotationForm key="create" mode="create" id={null} />
    </Suspense>
  );
}
