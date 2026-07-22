import StockReclassificationForm from "@/components/forms/inventory/StockReclassificationForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function StockReclassificationEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <StockReclassificationForm mode="edit" id={id} />;
}
