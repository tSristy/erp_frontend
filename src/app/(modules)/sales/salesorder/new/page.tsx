import { Suspense } from "react";
import SalesOrderForm from "@/components/forms/sales/SalesOrderForm";

export default function SalesOrderNewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading sales order form...</div>}>
      <SalesOrderForm key="create" mode="create" id={null} />
    </Suspense>
  );
}
