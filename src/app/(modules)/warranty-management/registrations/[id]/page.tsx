import WarrantyRegistrationForm from "@/components/forms/warranty-management/WarrantyRegistrationForm";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string | string[] }>;
};

export default async function WarrantyRegistrationDetailsPage({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const mode = query.mode === "view" ? "view" : "edit";
  return <WarrantyRegistrationForm key={`${mode}:${id}`} mode={mode} id={id} />;
}
