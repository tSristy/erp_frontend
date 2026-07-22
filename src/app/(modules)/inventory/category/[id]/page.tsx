import CategoryForm from "@/components/forms/inventory/CategoryForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CategoryEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <CategoryForm mode="edit" id={id} />;
}
