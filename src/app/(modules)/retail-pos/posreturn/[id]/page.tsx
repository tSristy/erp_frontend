"use client";

import { useParams, useSearchParams } from "next/navigation";
import PosreturnForm from "@/components/forms/retail-pos/PosreturnForm";

type PosReturnRouteParams = {
  id?: string;
};

export default function PosreturnDetailsPage() {
  const params = useParams<PosReturnRouteParams>();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "view" ? "view" : "edit";

  return (
    <PosreturnForm
      key={`${mode}:${params.id ?? ""}`}
      mode={mode}
      id={params.id ?? null}
    />
  );
}
