import BrandForm from "@/components/forms/inventory/BrandForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BrandEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <BrandForm mode="edit" id={id} />;
}
