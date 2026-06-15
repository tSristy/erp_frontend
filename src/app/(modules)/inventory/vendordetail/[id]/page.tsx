"use client";

import { useParams, useSearchParams } from "next/navigation";
import VendorDetailForm from "@/components/forms/inventory/VendorDetailForm";

type VendorDetailRouteParams = {
  id?: string;
};

export default function VendorDetailDetailsPage() {
  const params = useParams<VendorDetailRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <VendorDetailForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
