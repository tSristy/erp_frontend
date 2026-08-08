import PaymentReceiptForm from "@/components/forms/finance/PaymentReceiptForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function EditPaymentReceiptPage({ 
  params, 
  searchParams 
}: { 
  params: { id: string }, 
  searchParams: { mode?: string } 
}) {
  const mode = (searchParams.mode as FinanceFormMode) || "edit";
  return <PaymentReceiptForm mode={mode} id={params.id} />;
}
