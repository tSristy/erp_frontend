"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import QualityControlForm from "@/components/forms/manufacturing/QualityControlForm";

function QualityControlDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isEdit = searchParams.get("edit") === "true";

  return (
    <QualityControlForm
      id={params.id}
      isEdit={isEdit}
      readOnly={!isEdit}
    />
  );
}

export default function QualityControlDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading...</div>}>
      <QualityControlDetailContent />
    </Suspense>
  );
}
