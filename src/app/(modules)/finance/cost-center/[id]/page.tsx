import CostCenterForm from "@/components/forms/finance/CostCenterForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function EditCostCenterPage({ 
  params, 
  searchParams 
}: { 
  params: { id: string }, 
  searchParams: { mode?: string } 
}) {
  const mode = (searchParams.mode as FinanceFormMode) || "edit";
  return <CostCenterForm mode={mode} id={params.id} />;
}
