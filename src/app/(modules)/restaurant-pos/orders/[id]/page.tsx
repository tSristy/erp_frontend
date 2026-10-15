import { Suspense } from "react";
import OrdersForm from "@/components/forms/restaurant-pos/OrdersForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrdersEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading order form...</div>}>
      <OrdersForm mode="edit" id={id} />
    </Suspense>
  );
}
