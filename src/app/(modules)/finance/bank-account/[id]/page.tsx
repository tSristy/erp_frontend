import BankAccountForm from "@/components/forms/finance/BankAccountForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default async function BankAccountDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { id } = await params;
  const { mode: requestedMode } = await searchParams;
  const mode: FinanceFormMode = requestedMode === "view" ? "view" : "edit";

  return <BankAccountForm mode={mode} id={id} />;
}
