"use client";

import { useParams, useSearchParams } from "next/navigation";
import ShiftForm from "@/components/forms/hr/ShiftForm";

export default function ShiftDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <ShiftForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
