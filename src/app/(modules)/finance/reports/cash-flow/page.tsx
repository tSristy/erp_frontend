import React from "react";
import FinancialStatementViewer from "@/components/finance/FinancialStatementViewer";

export default function CashFlowPage() {
  return (
    <FinancialStatementViewer 
      reportType="CASH_FLOW"
      title="Statement of Cash Flows"
      description="A financial statement that summarizes the amount of cash and cash equivalents entering and leaving a company."
    />
  );
}
