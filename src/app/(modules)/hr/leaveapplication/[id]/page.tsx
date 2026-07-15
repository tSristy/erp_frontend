"use client";

import { useParams, useSearchParams } from "next/navigation";
import LeaveApplicationForm from "@/components/forms/hr/LeaveApplicationForm";

export default function LeaveApplicationDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <LeaveApplicationForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
