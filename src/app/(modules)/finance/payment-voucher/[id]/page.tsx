import PaymentVoucherForm from "@/components/forms/finance/PaymentVoucherForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default async function EditPaymentVoucherPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = (query.mode as FinanceFormMode) || "edit";

  return <PaymentVoucherForm mode={mode} id={id} />;
}
