import WarehouseManageClient from "./ManageClient";
import { resolveManageMode } from "../../_data/entities";

export default async function WarehouseManagePage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; id?: string }>;
}) {
  const params = await searchParams;
  const mode = resolveManageMode(params.mode ?? null);
  const recordId = params.id ? Number(params.id) : null;

  return <WarehouseManageClient key={`${mode}-${recordId ?? "new"}`} mode={mode} recordId={recordId} />;
}
