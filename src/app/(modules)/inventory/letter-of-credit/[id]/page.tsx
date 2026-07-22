import LetterOfCreditForm from "@/components/forms/inventory/LetterOfCreditForm";

type EditPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LetterOfCreditEditPage({ params }: EditPageProps) {
  const { id } = await params;
  return <LetterOfCreditForm mode="edit" id={id} />;
}
