import PurchaseOrderForm from "@/components/forms/inventory/PurchaseOrderForm";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PurchaseOrderManagePage({ params }: PageProps) {
  const { id } = await params;

  return <PurchaseOrderForm key={`view:${id}`} mode="view" id={id} />;
}
