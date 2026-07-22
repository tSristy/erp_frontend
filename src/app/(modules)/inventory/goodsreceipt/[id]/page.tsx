import GoodsReceiptForm from "@/components/forms/inventory/GoodsReceiptForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function GoodsReceiptEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <GoodsReceiptForm mode="edit" id={id} />;
}
