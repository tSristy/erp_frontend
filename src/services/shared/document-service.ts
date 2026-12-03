import { api } from "@/utils/api.service";

export interface StoredDocumentRecord {
  id: number;
  moduleCode: string;
  entityType: string;
  entityId?: string;
  documentCategory?: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  checksumSha256?: string;
  createdAt?: string;
}

export async function uploadDocument(params: {
  file: File;
  moduleCode: string;
  entityType: string;
  entityId?: string;
  documentCategory?: string;
}): Promise<StoredDocumentRecord> {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("moduleCode", params.moduleCode);
  formData.append("entityType", params.entityType);
  if (params.entityId) formData.append("entityId", params.entityId);
  if (params.documentCategory) formData.append("documentCategory", params.documentCategory);

  const res = await api.upload("/api/v1/documents/upload", formData);
  if (!res.success) {
    throw new Error(res.message || "Failed to upload document");
  }
  return res.data as StoredDocumentRecord;
}

export async function uploadPublicAdmissionDocument(params: {
  file: File;
  admissionCycleId: number;
  documentCategory?: string;
}): Promise<StoredDocumentRecord> {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("admissionCycleId", String(params.admissionCycleId));
  if (params.documentCategory) formData.append("documentCategory", params.documentCategory);

  const res = await api.upload("/api/v1/education/public/documents/upload", formData);
  if (!res.success) {
    throw new Error(res.message || "Failed to upload supporting document");
  }
  return res.data as StoredDocumentRecord;
}

export async function downloadStoredDocument(id: number, fallbackName = "document"): Promise<void> {
  const res = await api.download(`/api/v1/documents/${id}/download`);
  if (!res.success || !res.blob) {
    throw new Error(res.message || "Failed to download document");
  }
  const url = window.URL.createObjectURL(res.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = res.fileName || fallbackName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
