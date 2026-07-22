import ItemsForm from "@/components/forms/restaurant-pos/ItemsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ItemsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ItemsForm mode="edit" id={id} />;
}
