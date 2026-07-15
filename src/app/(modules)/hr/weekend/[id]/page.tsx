"use client";

import { useParams, useSearchParams } from "next/navigation";
import WeekendForm from "@/components/forms/hr/WeekendForm";

export default function WeekendDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <WeekendForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
