"use client";

import { useParams, useSearchParams } from "next/navigation";
import LocationForm from "@/components/forms/organizations/LocationForm";

type LocationRouteParams = {
  id?: string;
};

export default function LocationDetailsPage() {
  const params = useParams<LocationRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <LocationForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
