import StockReclassificationForm from "@/components/forms/inventory/StockReclassificationForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function StockReclassificationManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <StockReclassificationForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
