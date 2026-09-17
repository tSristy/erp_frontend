import PaymentReceiptForm from "@/components/forms/finance/PaymentReceiptForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default async function EditPaymentReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = (query.mode as FinanceFormMode) || "edit";

  return <PaymentReceiptForm mode={mode} id={id} />;
}
