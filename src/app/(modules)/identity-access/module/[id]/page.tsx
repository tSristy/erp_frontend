"use client";

import { useParams, useSearchParams } from "next/navigation";
import ModuleForm from "@/components/forms/identity-access/ModuleForm";

type ModuleRouteParams = {
  id?: string;
};

export default function ModuleDetailsPage() {
  const params = useParams<ModuleRouteParams>();
  const searchParams = useSearchParams();

  const isViewMode = searchParams.get("mode") === "view";

  return (
    <ModuleForm
      mode={isViewMode ? "view" : "edit"}
      id={params.id ?? null}
    />
  );
}
