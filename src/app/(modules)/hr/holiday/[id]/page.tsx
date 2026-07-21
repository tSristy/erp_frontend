"use client";

import { useParams, useSearchParams } from "next/navigation";
import HolidayForm from "@/components/forms/hr/HolidayForm";

export default function HolidayDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <HolidayForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
