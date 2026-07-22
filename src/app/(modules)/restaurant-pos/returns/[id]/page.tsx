import ReturnsForm from "@/components/forms/restaurant-pos/ReturnsForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReturnsEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <ReturnsForm mode="edit" id={id} />;
}
