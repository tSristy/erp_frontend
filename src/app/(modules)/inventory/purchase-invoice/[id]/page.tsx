import PurchaseInvoiceForm from "@/components/forms/inventory/PurchaseInvoiceForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function PurchaseInvoiceManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <PurchaseInvoiceForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
