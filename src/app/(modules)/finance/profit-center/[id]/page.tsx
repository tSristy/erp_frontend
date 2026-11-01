import ProfitCenterForm from "@/components/forms/finance/ProfitCenterForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default async function EditProfitCenterPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>,
  searchParams: Promise<{ mode?: string }>
}) {
  const { id } = await params;
  const { mode: requestedMode } = await searchParams;
  const mode = (requestedMode as FinanceFormMode) || "edit";
  return <ProfitCenterForm mode={mode} id={id} />;
}
