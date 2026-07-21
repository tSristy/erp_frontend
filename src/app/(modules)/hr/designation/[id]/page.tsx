"use client";

import { useParams, useSearchParams } from "next/navigation";
import DesignationForm from "@/components/forms/hr/DesignationForm";

type HrRouteParams = {
  id?: string;
};

export default function DesignationDetailsPage() {
  const params = useParams<HrRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <DesignationForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
