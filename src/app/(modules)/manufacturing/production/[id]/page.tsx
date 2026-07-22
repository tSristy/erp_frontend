import ProductionForm from "@/components/forms/manufacturing/ProductionForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductionEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ProductionForm mode="edit" id={id} />;
}
