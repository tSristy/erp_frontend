"use client";

import { useParams, useSearchParams } from "next/navigation";
import BusinessPartnerForm from "@/components/forms/inventory/BusinessPartnerForm";

type InventoryRouteParams = {
  id?: string;
};

export default function BusinessPartnerDetailsPage() {
  const params = useParams<InventoryRouteParams>();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "edit" ? "edit" : "view";

  return (
    <BusinessPartnerForm
      key={`${mode}:${params.id ?? "new"}`}
      mode={mode}
      id={params.id ?? null}
    />
  );
}
