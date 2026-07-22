import BatchForm from "@/components/forms/inventory/BatchForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BatchEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <BatchForm mode="edit" id={id} />;
}
