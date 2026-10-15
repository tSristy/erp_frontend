import RegisteredproductsForm from "@/components/forms/service-crm/RegisteredproductsForm";

type ViewPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ViewPage({ params }: ViewPageProps) {
  const { id } = await params;
  return <RegisteredproductsForm mode="view" id={id} />;
}
