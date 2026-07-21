"use client";

import { useParams, useSearchParams } from "next/navigation";
import DepartmentForm from "@/components/forms/hr/DepartmentForm";

type HrRouteParams = {
  id?: string;
};

export default function DepartmentDetailsPage() {
  const params = useParams<HrRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <DepartmentForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "new"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
