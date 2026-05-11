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
  locationRecords,
  locationTypes,
  type LocationRecord,
  type ManageMode,
} from "../../_data/entities";

const initialState: LocationRecord = {
  id: 0,
  code: "",
  name: "",
  type: "",
  active: true,
  pickable: true,
  receivable: true,
  dispatchable: true,
  quarantine: false,
  damageLocation: false,
  returnLocation: false,
  sequenceNo: "",
  maxWeight: "",
  maxVolume: "",
  currentCapacity: "",
  remarks: "",
  parent: "",
};

export default function LocationManageClient({
  mode,
  recordId,
}: {
  mode: ManageMode;
  recordId: number | null;
}) {
  const isViewMode = mode === "view";
  const parentLocations = locationRecords.map((location) => location.name);

  const selectedRecord = useMemo(
    () => locationRecords.find((record) => record.id === recordId),
    [recordId]
  );

  const [formData, setFormData] = useState<LocationRecord>(() =>
    selectedRecord ? { ...selectedRecord } : { ...initialState }
  );

  const updateField = <K extends keyof LocationRecord>(
    key: K,
    value: LocationRecord[K]
  ) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    console.log(`Saving location form in ${mode} mode`, formData);
  };

  const title =
    mode === "create" ? "Create Location" : mode === "edit" ? "Edit Location" : "View Location";

  return (
    <FormShell
      formId="organization-location-form"
      title={title}
      subtitle="Organization location profile management"
      onSubmit={handleSubmit}
      showSave={!isViewMode}
      sidebar={
        <>
          <SidebarCard title="Movement Rules">
            <ToggleField title="Active" description="Keep this location available in operational flows." checked={formData.active} onChange={(checked) => updateField("active", checked)} accent="emerald" disabled={isViewMode} />
            <ToggleField title="Pickable" description="Allow picking inventory from this location." checked={formData.pickable} onChange={(checked) => updateField("pickable", checked)} disabled={isViewMode} />
            <ToggleField title="Receivable" description="Allow receiving stock into this location." checked={formData.receivable} onChange={(checked) => updateField("receivable", checked)} disabled={isViewMode} />
            <ToggleField title="Dispatchable" description="Allow dispatch from this location." checked={formData.dispatchable} onChange={(checked) => updateField("dispatchable", checked)} disabled={isViewMode} />
          </SidebarCard>

          <SidebarCard title="Special Flags">
            <ToggleField title="Quarantine" description="Reserve this location for quarantined goods." checked={formData.quarantine} onChange={(checked) => updateField("quarantine", checked)} accent="red" disabled={isViewMode} />
            <ToggleField title="Damage Location" description="Use for damaged items only." checked={formData.damageLocation} onChange={(checked) => updateField("damageLocation", checked)} accent="red" disabled={isViewMode} />
            <ToggleField title="Return Location" description="Use for customer or supplier returns." checked={formData.returnLocation} onChange={(checked) => updateField("returnLocation", checked)} disabled={isViewMode} />
          </SidebarCard>

          <SidebarCard title="Quick View">
            <MetaItem label="Mode" value={mode.toUpperCase()} />
            <MetaItem label="Record ID" value={formData.id ? String(formData.id) : "New"} />
            <MetaItem label="Type" value={formData.type || "Not selected"} />
          </SidebarCard>
        </>
      }
    >
      <FormSection title="Location Profile" description="Identity, type, and parent relationship fields.">
        <FieldGrid>
          <TextField label="Code" value={formData.code} onChange={(value) => updateField("code", value)} placeholder="LOC-001" disabled={isViewMode} />
          <TextField label="Name" value={formData.name} onChange={(value) => updateField("name", value)} placeholder="Aisle A1" disabled={isViewMode} />
          <SelectField label="Location Type" value={formData.type} onChange={(value) => updateField("type", value)} options={locationTypes} placeholder="Select type" disabled={isViewMode} />
          <SelectField label="Parent Location" value={formData.parent} onChange={(value) => updateField("parent", value)} options={parentLocations} placeholder="Select parent" disabled={isViewMode} />
          <TextField label="Sequence No" type="number" value={formData.sequenceNo} onChange={(value) => updateField("sequenceNo", value)} placeholder="10" disabled={isViewMode} />
        </FieldGrid>
      </FormSection>

      <FormSection title="Capacity and Notes" description="Numeric capacity fields plus remarks.">
        <FieldGrid>
          <TextField label="Max Weight" type="number" value={formData.maxWeight} onChange={(value) => updateField("maxWeight", value)} placeholder="0.00" disabled={isViewMode} />
          <TextField label="Max Volume" type="number" value={formData.maxVolume} onChange={(value) => updateField("maxVolume", value)} placeholder="0.00" disabled={isViewMode} />
          <TextField label="Current Capacity" type="number" value={formData.currentCapacity} onChange={(value) => updateField("currentCapacity", value)} placeholder="0.00" disabled={isViewMode} />
          <div />
          <FullWidthField>
            <TextAreaField label="Remarks" value={formData.remarks} onChange={(value) => updateField("remarks", value)} placeholder="Operational notes for this location" disabled={isViewMode} />
          </FullWidthField>
        </FieldGrid>
      </FormSection>
    </FormShell>
  );
}
