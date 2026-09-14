import PurchaseOrderForm from "@/components/forms/inventory/PurchaseOrderForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
};

export default async function PurchaseOrderManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const sParams = await searchParams;
  const mode = sParams.mode === "edit" ? "edit" : "view";

  return <PurchaseOrderForm key={`${mode}:${id}`} mode={mode as "edit" | "view"} id={id} />;
}
