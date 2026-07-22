import SalesOrderForm from "@/components/forms/sales/SalesOrderForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SalesOrderEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <SalesOrderForm mode="edit" id={id} />;
}
