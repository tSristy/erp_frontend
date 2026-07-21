"use client";

import { useParams, useSearchParams } from "next/navigation";
import LeaveBalanceForm from "@/components/forms/hr/LeaveBalanceForm";

export default function LeaveBalanceDetailsPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const isViewMode = searchParams.get("mode") === "view";

  return <LeaveBalanceForm mode={isViewMode ? "view" : "edit"} id={params.id ?? null} />;
}
