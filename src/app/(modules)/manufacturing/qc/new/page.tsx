"use client";

import React, { Suspense } from "react";
import QualityControlForm from "@/components/forms/manufacturing/QualityControlForm";

export default function NewQualityControlPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading...</div>}>
      <QualityControlForm />
    </Suspense>
  );
}
