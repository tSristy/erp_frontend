"use client";

import { useParams, useSearchParams } from "next/navigation";
import DeliveryNoteForm from "@/components/forms/sales/DeliveryNoteForm";

type DeliveryNoteRouteParams = {
  id?: string;
};

export default function DeliveryNoteDetailsPage() {
  const params = useParams<DeliveryNoteRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <DeliveryNoteForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
