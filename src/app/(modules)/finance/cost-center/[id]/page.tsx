import CostCenterForm from "@/components/forms/finance/CostCenterForm";
import type { FinanceFormMode } from "@/types/finance/finance";

export default async function EditCostCenterPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>,
  searchParams: Promise<{ mode?: string }>
}) {
  const { id } = await params;
  const { mode: requestedMode } = await searchParams;
  const mode = (requestedMode as FinanceFormMode) || "edit";
  return <CostCenterForm mode={mode} id={id} />;
}
