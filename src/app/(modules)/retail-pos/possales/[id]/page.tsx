"use client";

import { useParams, useSearchParams } from "next/navigation";
import PossalesForm from "@/components/forms/retail-pos/PossalesForm";

type PosSalesRouteParams = {
  id?: string;
};

export default function PossalesDetailsPage() {
  const params = useParams<PosSalesRouteParams>();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "view" ? "view" : "edit";

  return (
    <PossalesForm
      key={`${mode}:${params.id ?? ""}`}
      mode={mode}
      id={params.id ?? null}
    />
  );
}
