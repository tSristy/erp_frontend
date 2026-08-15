import LoanForm from "@/components/forms/finance/LoanForm";

export default async function EditLoanPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  return <LoanForm mode="edit" id={resolvedParams.id} />;
}
