import { api } from "@/utils/api.service";
import type { EmployeePromotionData, EmployeePromotionFormData, EmployeePromotionListResponse, EmployeePromotionPayload, FetchEmployeePromotionParams } from "@/types/hr/employee-promotion";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

type UnknownRecord = Record<string, unknown>;

function getObject(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function readEntityId(value: unknown): string | number | null {
  const nested = getObject(value);
  const candidate = nested?.id ?? nested?.value ?? value;
  if (candidate === null || candidate === undefined || String(candidate).trim() === "") return null;
  return typeof candidate === "number" ? candidate : String(candidate);
}

function readEntityLabel(value: unknown): string {
  const nested = getObject(value);
  if (nested) {
    return toStringValue(nested.fullName ?? nested.name ?? nested.employeeCode ?? nested.code ?? nested.label);
  }
  return typeof value === "string" ? value : "";
}

function normalizeListResponse(data: unknown): { records: unknown[]; total: number } {
  if (Array.isArray(data)) return { records: data, total: data.length };
  const root = getObject(data) ?? {};
  const nestedData = getObject(root.data);
  const payload = nestedData ?? root;
  const records =
    (Array.isArray(payload.content) && payload.content) ||
    (Array.isArray(payload.records) && payload.records) ||
    (Array.isArray(payload.items) && payload.items) ||
    (Array.isArray(payload.results) && payload.results) ||
    (Array.isArray(payload.data) && payload.data) || [];
  const rawTotal = payload.totalElements ?? payload.totalRecords ?? payload.totalItems ?? payload.total ??
    root.totalElements ?? root.totalRecords ?? root.totalItems ?? root.total ?? records.length;
  const total = Number(rawTotal);
  return { records, total: Number.isFinite(total) ? total : records.length };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) return `${fallback}: ${result.error}`;
  if (result.error && typeof result.error === "object") {
    const error = result.error as UnknownRecord;
    const detail = error.message ?? error.error ?? error.detail;
    if (detail) return `${fallback}: ${String(detail)}`;
  }
  return result.message || fallback;
}

const BASE_PATH = "/api/v1/hr/employee-promotions";
export const emptyEmployeePromotionFormData: EmployeePromotionFormData = { employeeId: "", previousDesignationId: "", newDesignationId: "", promotionDate: "", remarks: "" };
function getEndpoint(id:string|number){const value=String(id).trim();if(!value)throw new Error("Employee promotion ID is required.");return `${BASE_PATH}/${encodeURIComponent(value)}`;}
export function mapEmployeePromotionRecord(record:unknown):EmployeePromotionData{const item=getObject(record)??{};const employeeValue=item.employee??item.employeeId;const previous=item.previousDesignation??item.previousDesignationId??item.oldDesignation;const next=item.newDesignation??item.newDesignationId??item.designation;return{id:toStringValue(item.id),employeeId:readEntityId(item.employeeId??employeeValue),employee:readEntityLabel(item.employee??item.employeeName??item.employeeCode),previousDesignationId:readEntityId(item.previousDesignationId??previous),previousDesignation:readEntityLabel(item.previousDesignation??item.previousDesignationName??item.oldDesignation),newDesignationId:readEntityId(item.newDesignationId??next),newDesignation:readEntityLabel(item.newDesignation??item.newDesignationName??item.designation),promotionDate:toStringValue(item.promotionDate??item.effectiveDate),remarks:toStringValue(item.remarks??item.remark)}}
export function mapEmployeePromotionToFormData(record:unknown):EmployeePromotionFormData{const item=mapEmployeePromotionRecord(record);return{employeeId:item.employeeId?String(item.employeeId):"",previousDesignationId:item.previousDesignationId?String(item.previousDesignationId):"",newDesignationId:item.newDesignationId?String(item.newDesignationId):"",promotionDate:item.promotionDate,remarks:item.remarks}}
export function buildEmployeePromotionPayload(formData:EmployeePromotionFormData):EmployeePromotionPayload{const employeeId=Number(formData.employeeId);const previousDesignationId=Number(formData.previousDesignationId);const newDesignationId=Number(formData.newDesignationId);const promotionDate=formData.promotionDate.trim();const remarks=formData.remarks.trim();if(!Number.isInteger(employeeId)||employeeId<=0)throw new Error("Employee is required.");if(!Number.isInteger(previousDesignationId)||previousDesignationId<=0)throw new Error("Previous designation is required.");if(!Number.isInteger(newDesignationId)||newDesignationId<=0)throw new Error("New designation is required.");if(previousDesignationId===newDesignationId)throw new Error("New designation must be different from previous designation.");if(!promotionDate)throw new Error("Promotion date is required.");return{employeeId,previousDesignationId,newDesignationId,promotionDate,...(remarks?{remarks}:{})}}
export async function fetchEmployeePromotions(params:FetchEmployeePromotionParams={}):Promise<EmployeePromotionListResponse>{
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );const size=Math.max(1,params.limit??10);const result=await api.get(request.endpoint, { params: request.params });if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee promotions"));const response=normalizeListResponse(result.data);return{data:response.records.map(mapEmployeePromotionRecord),total:response.total}}
export async function getEmployeePromotionById(id:string|number):Promise<EmployeePromotionFormData>{const result=await api.get(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee promotion"));return mapEmployeePromotionToFormData(result.data)}
export async function createEmployeePromotion(data:EmployeePromotionPayload){const result=await api.post(BASE_PATH,data);if(!result.success)throw new Error(formatApiError(result,"Failed to create employee promotion"));return result.data}
export async function updateEmployeePromotion(id:string|number,data:EmployeePromotionPayload){const result=await api.put(getEndpoint(id),data);if(!result.success)throw new Error(formatApiError(result,"Failed to update employee promotion"));return result.data}
export async function deleteEmployeePromotion(id:string|number){const result=await api.delete(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to delete employee promotion"));return result.data}
