import LetterOfCreditForm from "@/components/forms/inventory/LetterOfCreditForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ mode?: string }>;
};

export default async function LetterOfCreditManagePage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const mode = resolvedSearchParams.mode === "view" ? "view" : "edit";

  return <LetterOfCreditForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
