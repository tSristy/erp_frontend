"use client";

import { useParams } from "next/navigation";
import BusinessPartnerForm from "@/components/forms/inventory/BusinessPartnerForm";

type InventoryRouteParams = {
  id?: string;
};

export default function BusinessPartnerDetailsPage() {
  const params = useParams<InventoryRouteParams>();

  return (
    <BusinessPartnerForm
      key={`view:${params.id ?? "new"}`}
      mode="view"
      id={params.id ?? null}
    />
  );
}
