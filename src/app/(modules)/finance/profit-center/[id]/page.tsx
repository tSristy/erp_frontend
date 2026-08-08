import ProfitCenterForm from "@/components/forms/finance/ProfitCenterForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function EditProfitCenterPage({ 
  params, 
  searchParams 
}: { 
  params: { id: string }, 
  searchParams: { mode?: string } 
}) {
  const mode = (searchParams.mode as FinanceFormMode) || "edit";
  return <ProfitCenterForm mode={mode} id={params.id} />;
}
