import ProductForm from "@/components/forms/inventory/ProductForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ProductForm mode="edit" id={id} />;
}
