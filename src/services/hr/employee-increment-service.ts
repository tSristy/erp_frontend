import { api } from "@/utils/api.service";
import type { EmployeeIncrementData, EmployeeIncrementFormData, EmployeeIncrementListResponse, EmployeeIncrementPayload, FetchEmployeeIncrementParams } from "@/types/hr/employee-increment";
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

const BASE_PATH = "/api/v1/hr/employee-increments";
export const emptyEmployeeIncrementFormData: EmployeeIncrementFormData = { employeeId: "", previousSalary: "0", newSalary: "0", incrementDate: "", remarks: "" };
function getEndpoint(id:string|number){const value=String(id).trim();if(!value)throw new Error("Employee increment ID is required.");return `${BASE_PATH}/${encodeURIComponent(value)}`;}
function salary(value: unknown){return toStringValue(value,"0");}
export function mapEmployeeIncrementRecord(record:unknown):EmployeeIncrementData{const item=getObject(record)??{};const employeeValue=item.employee??item.employeeId;return{id:toStringValue(item.id),employeeId:readEntityId(item.employeeId??employeeValue),employee:readEntityLabel(item.employee??item.employeeName??item.employeeCode),previousSalary:salary(item.previousSalary??item.oldSalary),newSalary:salary(item.newSalary??item.currentSalary),incrementDate:toStringValue(item.incrementDate??item.effectiveDate),remarks:toStringValue(item.remarks??item.remark)}}
export function mapEmployeeIncrementToFormData(record:unknown):EmployeeIncrementFormData{const item=mapEmployeeIncrementRecord(record);return{employeeId:item.employeeId?String(item.employeeId):"",previousSalary:String(item.previousSalary??"0"),newSalary:String(item.newSalary??"0"),incrementDate:item.incrementDate,remarks:item.remarks}}
function parseMoney(value:string,label:string){const parsed=Number(value);if(!Number.isFinite(parsed)||parsed<0)throw new Error(`${label} must be a valid non-negative number.`);return parsed;}
export function buildEmployeeIncrementPayload(formData:EmployeeIncrementFormData):EmployeeIncrementPayload{const employeeId=Number(formData.employeeId);const previousSalary=parseMoney(formData.previousSalary,"Previous salary");const newSalary=parseMoney(formData.newSalary,"New salary");const incrementDate=formData.incrementDate.trim();const remarks=formData.remarks.trim();if(!Number.isInteger(employeeId)||employeeId<=0)throw new Error("Employee is required.");if(!incrementDate)throw new Error("Increment date is required.");return{employeeId,previousSalary,newSalary,incrementDate,...(remarks?{remarks}:{})}}
export async function fetchEmployeeIncrements(params:FetchEmployeeIncrementParams={}):Promise<EmployeeIncrementListResponse>{
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    toApiPage(params.page),
  );const size=Math.max(1,params.limit??10);const result=await api.get(request.endpoint, { params: request.params });if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee increments"));const response=normalizeListResponse(result.data);return{data:response.records.map(mapEmployeeIncrementRecord),total:response.total}}
export async function getEmployeeIncrementById(id:string|number):Promise<EmployeeIncrementFormData>{const result=await api.get(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to fetch employee increment"));return mapEmployeeIncrementToFormData(result.data)}
export async function createEmployeeIncrement(data:EmployeeIncrementPayload){const result=await api.post(BASE_PATH,data);if(!result.success)throw new Error(formatApiError(result,"Failed to create employee increment"));return result.data}
export async function updateEmployeeIncrement(id:string|number,data:EmployeeIncrementPayload){const result=await api.put(getEndpoint(id),data);if(!result.success)throw new Error(formatApiError(result,"Failed to update employee increment"));return result.data}
export async function deleteEmployeeIncrement(id:string|number){const result=await api.delete(getEndpoint(id));if(!result.success)throw new Error(formatApiError(result,"Failed to delete employee increment"));return result.data}
