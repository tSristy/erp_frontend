import AttributeForm from "@/components/forms/inventory/AttributeForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AttributeEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <AttributeForm mode="edit" id={id} />;
}
