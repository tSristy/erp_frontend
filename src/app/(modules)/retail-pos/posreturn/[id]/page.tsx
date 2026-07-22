import PosreturnForm from "@/components/forms/retail-pos/PosreturnForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PosreturnEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <PosreturnForm mode="edit" id={id} />;
}
