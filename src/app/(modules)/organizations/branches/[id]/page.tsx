"use client";

import { useParams, useSearchParams } from "next/navigation";
import BranchForm from "@/components/forms/organizations/BranchForm";

type BranchRouteParams = {
  id?: string;
};

export default function BranchDetailsPage() {
  const params = useParams<BranchRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <BranchForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
