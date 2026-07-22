import OrdersForm from "@/components/forms/restaurant-pos/OrdersForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrdersEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <OrdersForm mode="edit" id={id} />;
}
