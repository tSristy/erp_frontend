import { Suspense } from "react";
import ReturnsForm from "@/components/forms/restaurant-pos/ReturnsForm";

export default function ReturnsNewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-10 text-center text-sm text-slate-400">Loading return form...</div>}>
      <ReturnsForm mode="create" id={null} />
    </Suspense>
  );
}
