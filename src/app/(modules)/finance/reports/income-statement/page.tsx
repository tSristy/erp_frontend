import React from "react";
import FinancialStatementViewer from "@/components/finance/FinancialStatementViewer";

export default function IncomeStatementPage() {
  return (
    <FinancialStatementViewer 
      reportType="INCOME_STATEMENT"
      title="Income Statement (Profit & Loss)"
      description="A financial statement that shows the company's revenues and expenses during a particular period, indicating how the revenues are transformed into the net income or net profit."
    />
  );
}
