import UnitOfMeasureForm from "@/components/forms/inventory/UnitOfMeasureForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function UnitOfMeasureEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <UnitOfMeasureForm mode="edit" id={id} />;
}
