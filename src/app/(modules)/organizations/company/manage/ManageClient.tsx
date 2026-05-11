"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  FieldGrid,
  FormSection,
  FormShell,
  FullWidthField,
  MetaItem,
  SelectField,
  SidebarCard,
  TextAreaField,
  TextField,
  ToggleField,
} from "../../_components/FormScaffold";
import {
  companyRecords,
  type CompanyRecord,
  type ManageMode,
} from "../../_data/entities";

const initialState: CompanyRecord = {
  id: 0,
  code: "",
  name: "",
  shortName: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  country: "",
  division: "",
  district: "",
  city: "",
  zipCode: "",
  address: "",
  taxNumber: "",
  vatNumber: "",
  tradeLicenseNo: "",
  currencyCode: "",
  timezone: "",
  languageCode: "",
  logoUrl: "",
  active: true,
  startDate: "",
  endDate: "",
};

export default function CompanyManageClient({
  mode,
  recordId,
}: {
  mode: ManageMode;
  recordId: number | null;
}) {
  const isViewMode = mode === "view";

  const selectedRecord = useMemo(
    () => companyRecords.find((record) => record.id === recordId),
    [recordId]
  );

  const [formData, setFormData] = useState<CompanyRecord>(() =>
    selectedRecord ? { ...selectedRecord } : { ...initialState }
  );

  const updateField = <K extends keyof CompanyRecord>(
    key: K,
    value: CompanyRecord[K]
  ) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    console.log(`Saving company form in ${mode} mode`, formData);
  };

  const title =
    mode === "create" ? "Create Company" : mode === "edit" ? "Edit Company" : "View Company";

  return (
    <FormShell
      formId="organization-company-form"
      title={title}
      subtitle="Organization company profile management"
      onSubmit={handleSubmit}
      showSave={!isViewMode}
      sidebar={
        <>
          <SidebarCard title="Company Status">
            <ToggleField
              title="Active"
              description="Allow this company profile to be used across organization workflows."
              checked={formData.active}
              onChange={(checked) => updateField("active", checked)}
              accent="emerald"
              disabled={isViewMode}
            />
          </SidebarCard>

          <SidebarCard title="Lifecycle">
            <MetaItem label="Mode" value={mode.toUpperCase()} />
            <MetaItem label="Record ID" value={formData.id ? String(formData.id) : "New"} />
            <MetaItem label="Start Date" value={formData.startDate || "Not set"} />
            <MetaItem label="End Date" value={formData.endDate || "Open ended"} />
          </SidebarCard>
        </>
      }
    >
      <FormSection title="Company Profile" description="Core company identity fields.">
        <FieldGrid>
          <TextField label="Code" value={formData.code} onChange={(value) => updateField("code", value)} placeholder="COMP-001" disabled={isViewMode} />
          <TextField label="Name" value={formData.name} onChange={(value) => updateField("name", value)} placeholder="Technobangla Limited" disabled={isViewMode} />
          <TextField label="Short Name" value={formData.shortName} onChange={(value) => updateField("shortName", value)} placeholder="TBL" disabled={isViewMode} />
          <TextField label="Website" type="url" value={formData.website} onChange={(value) => updateField("website", value)} placeholder="https://example.com" disabled={isViewMode} />
          <TextField label="Email" type="email" value={formData.email} onChange={(value) => updateField("email", value)} placeholder="info@company.com" disabled={isViewMode} />
          <TextField label="Phone" type="tel" value={formData.phone} onChange={(value) => updateField("phone", value)} placeholder="+880 2 000000" disabled={isViewMode} />
          <TextField label="Mobile" type="tel" value={formData.mobile} onChange={(value) => updateField("mobile", value)} placeholder="+880 1XXXXXXXXX" disabled={isViewMode} />
          <TextField label="Logo URL" type="url" value={formData.logoUrl} onChange={(value) => updateField("logoUrl", value)} placeholder="https://cdn.example.com/logo.png" disabled={isViewMode} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Address and Locale" description="Geographic and default locale settings.">
        <FieldGrid>
          <TextField label="Country" value={formData.country} onChange={(value) => updateField("country", value)} placeholder="Bangladesh" disabled={isViewMode} />
          <TextField label="Division" value={formData.division} onChange={(value) => updateField("division", value)} placeholder="Dhaka" disabled={isViewMode} />
          <TextField label="District" value={formData.district} onChange={(value) => updateField("district", value)} placeholder="Dhaka" disabled={isViewMode} />
          <TextField label="City" value={formData.city} onChange={(value) => updateField("city", value)} placeholder="Dhaka" disabled={isViewMode} />
          <TextField label="Zip Code" value={formData.zipCode} onChange={(value) => updateField("zipCode", value)} placeholder="1207" disabled={isViewMode} />
          <SelectField label="Currency Code" value={formData.currencyCode} onChange={(value) => updateField("currencyCode", value)} options={["BDT", "USD", "EUR", "GBP"]} placeholder="Select currency" disabled={isViewMode} />
          <SelectField label="Timezone" value={formData.timezone} onChange={(value) => updateField("timezone", value)} options={["Asia/Dhaka", "UTC", "Asia/Kolkata"]} placeholder="Select timezone" disabled={isViewMode} />
          <SelectField label="Language Code" value={formData.languageCode} onChange={(value) => updateField("languageCode", value)} options={["en", "bn", "en-GB"]} placeholder="Select language" disabled={isViewMode} />
          <FullWidthField>
            <TextAreaField label="Address" value={formData.address} onChange={(value) => updateField("address", value)} placeholder="Full company address" disabled={isViewMode} />
          </FullWidthField>
        </FieldGrid>
      </FormSection>

      <FormSection title="Compliance and Period" description="Tax references and effective dates.">
        <FieldGrid>
          <TextField label="Tax Number" value={formData.taxNumber} onChange={(value) => updateField("taxNumber", value)} placeholder="Enter tax number" disabled={isViewMode} />
          <TextField label="VAT Number" value={formData.vatNumber} onChange={(value) => updateField("vatNumber", value)} placeholder="Enter VAT number" disabled={isViewMode} />
          <TextField label="Trade License No" value={formData.tradeLicenseNo} onChange={(value) => updateField("tradeLicenseNo", value)} placeholder="Enter trade license number" disabled={isViewMode} />
          <div />
          <TextField label="Start Date" type="date" value={formData.startDate} onChange={(value) => updateField("startDate", value)} disabled={isViewMode} />
          <TextField label="End Date" type="date" value={formData.endDate} onChange={(value) => updateField("endDate", value)} disabled={isViewMode} />
        </FieldGrid>
      </FormSection>
    </FormShell>
  );
}
