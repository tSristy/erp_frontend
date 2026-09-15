"use client";

import { useParams, useSearchParams } from "next/navigation";
import TerritoryForm from "@/components/forms/organizations/TerritoryForm";

type TerritoryRouteParams = {
  id?: string;
};

export default function TerritoryDetailsPage() {
  const params = useParams<TerritoryRouteParams>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return (
    <TerritoryForm
      key={`${isViewMode ? "view" : "edit"}:${params.id ?? "unknown"}`}
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
