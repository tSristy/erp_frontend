import React from "react";
import FinancialStatementViewer from "@/components/finance/FinancialStatementViewer";

export default function BalanceSheetPage() {
  return (
    <FinancialStatementViewer 
      reportType="BALANCE_SHEET"
      title="Balance Sheet"
      description="A summary of the financial balances of an individual or organization, providing a snapshot of assets, liabilities, and equity."
    />
  );
}
