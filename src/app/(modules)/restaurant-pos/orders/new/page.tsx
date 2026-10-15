import { Suspense } from "react";
import OrdersForm from "@/components/forms/restaurant-pos/OrdersForm";

export default function OrdersNewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading order form...</div>}>
      <OrdersForm mode="create" id={null} />
    </Suspense>
  );
}
