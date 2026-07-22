import PossalesForm from "@/components/forms/retail-pos/PossalesForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PossalesEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <PossalesForm mode="edit" id={id} />;
}
