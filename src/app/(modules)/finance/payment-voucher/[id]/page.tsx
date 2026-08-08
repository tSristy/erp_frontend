import PaymentVoucherForm from "@/components/forms/finance/PaymentVoucherForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function EditPaymentVoucherPage({ 
  params, 
  searchParams 
}: { 
  params: { id: string }, 
  searchParams: { mode?: string } 
}) {
  const mode = (searchParams.mode as FinanceFormMode) || "edit";
  return <PaymentVoucherForm mode={mode} id={params.id} />;
}
