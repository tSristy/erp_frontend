"use client";

import { useParams, useSearchParams } from "next/navigation";
import BrandForm from "@/components/forms/inventory/BrandForm";

type BrandRouteParams = {
  id?: string;
};

export default function BrandDetailsPage() {
  const params = useParams<BrandRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BrandForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
