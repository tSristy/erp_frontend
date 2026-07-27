import StockTransferForm from "@/components/forms/inventory/StockTransferForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function StockTransferManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <StockTransferForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
