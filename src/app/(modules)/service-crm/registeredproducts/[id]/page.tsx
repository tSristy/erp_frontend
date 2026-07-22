import RegisteredproductsForm from "@/components/forms/service-crm/RegisteredproductsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RegisteredproductsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <RegisteredproductsForm mode="edit" id={id} />;
}
