"use client";

import { useParams, useSearchParams } from "next/navigation";
import CompanyForm from "@/components/forms/organizations/CompanyForm";

type CompanyRouteParams = {
  id?: string;
};

export default function CompanyDetailsPage() {
  const params = useParams<CompanyRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <CompanyForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
