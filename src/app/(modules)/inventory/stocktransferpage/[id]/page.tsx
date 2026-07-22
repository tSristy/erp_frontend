import StockTransferForm from "@/components/forms/inventory/StockTransferForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function StockTransferEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <StockTransferForm mode="edit" id={id} />;
}
