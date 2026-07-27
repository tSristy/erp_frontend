import GoodsReceiptForm from "@/components/forms/inventory/GoodsReceiptForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function GoodsReceiptManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <GoodsReceiptForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
