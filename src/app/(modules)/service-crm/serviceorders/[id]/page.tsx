import ServiceordersForm from "@/components/forms/service-crm/ServiceordersForm";
export default function EditServiceOrderPage({ params }: { params: { id: string } }) {
  return <ServiceordersForm mode="edit" id={params.id} />;
}
