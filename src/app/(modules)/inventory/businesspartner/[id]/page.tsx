"use client";

import { useParams, useSearchParams } from "next/navigation";
import BusinessPartnerForm from "@/components/forms/inventory/BusinessPartnerForm";

type BusinessPartnerRouteParams = {
  id?: string;
};

export default function BusinessPartnerDetailsPage() {
  const params = useParams<BusinessPartnerRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BusinessPartnerForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
