import BankAccountForm from "@/components/forms/finance/BankAccountForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function EditBankAccountPage({ 
  params, 
  searchParams 
}: { 
  params: { id: string }, 
  searchParams: { mode?: string } 
}) {
  const mode = (searchParams.mode as FinanceFormMode) || "edit";
  return <BankAccountForm mode={mode} id={params.id} />;
}
