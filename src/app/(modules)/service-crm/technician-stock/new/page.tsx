"use client";

import React, { Suspense } from "react";
import TechnicianStockForm from "@/components/forms/service-crm/TechnicianStockForm";

export default function NewTechnicianStockMovementPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500">Loading form...</div>
      }
    >
      <TechnicianStockForm />
    </Suspense>
  );
}
