import { api } from '@/utils/api.service';
import type {
  FiscalPeriodFormData,
  FiscalYearData,
  FiscalYearFormData,
} from '@/types/finance/finance';

export interface FiscalPeriodDTO {
  id?: number;
  periodName: string;
  startDate: string;
  endDate: string;
  status?: string;
  periodStatus?: string;
  periodNo?: number;
}

export interface FiscalYearDTO {
  id?: number;
  yearCode: string;
  startDate: string;
  endDate: string;
  active: boolean;
  closed: boolean;
  lines?: FiscalPeriodDTO[];
}

function formatDate(val: unknown): string {
  if (!val) return "";
  if (Array.isArray(val) && val.length >= 3) {
    const y = String(val[0]).padStart(4, "0");
    const m = String(val[1]).padStart(2, "0");
    const d = String(val[2]).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const str = String(val).trim();
  if (str.includes("T")) return str.split("T")[0];
  return str;
}

export function mapDtoToFiscalYearData(dto: FiscalYearDTO): FiscalYearData {
  return {
    id: Number(dto.id),
    yearCode: dto.yearCode || "",
    startDate: formatDate(dto.startDate),
    endDate: formatDate(dto.endDate),
    active: Boolean(dto.active),
    closed: Boolean(dto.closed),
    totalPeriods: Array.isArray(dto.lines) ? dto.lines.length : 0,
  };
}

export function mapDtoToFormData(dto: FiscalYearDTO): FiscalYearFormData {
  return {
    yearCode: dto.yearCode || "",
    startDate: formatDate(dto.startDate),
    endDate: formatDate(dto.endDate),
    active: dto.active ?? true,
    closed: Boolean(dto.closed),
    periods: Array.isArray(dto.lines)
      ? dto.lines.map((p, idx) => ({
          id: p.id ? String(p.id) : `period-${idx + 1}`,
          periodName: p.periodName || "",
          startDate: formatDate(p.startDate),
          endDate: formatDate(p.endDate),
          status: p.status || p.periodStatus || "OPEN",
        }))
      : [],
  };
}

export function mapFormDataToDto(formData: FiscalYearFormData): FiscalYearDTO {
  return {
    yearCode: formData.yearCode.trim(),
    startDate: formData.startDate,
    endDate: formData.endDate,
    active: Boolean(formData.active),
    closed: Boolean(formData.closed),
    lines: (formData.periods || []).map((p) => {
      const numId = Number(p.id);
      return {
        ...(Number.isFinite(numId) && numId > 0 ? { id: numId } : {}),
        periodName: p.periodName.trim(),
        startDate: p.startDate,
        endDate: p.endDate,
        status: p.status || "OPEN",
      };
    }),
  };
}

export const FiscalYearService = {
  getAll: async (): Promise<FiscalYearDTO[]> => {
    const response = await api.get('/api/v1/finance/fiscal-years');
    if (!response.success) throw new Error(response.message || 'Failed to fetch fiscal years');
    return (response.data || []) as FiscalYearDTO[];
  },

  getById: async (id: number | string): Promise<FiscalYearDTO> => {
    const response = await api.get(`/api/v1/finance/fiscal-years/${id}`);
    if (!response.success) throw new Error(response.message || 'Failed to fetch fiscal year');
    return response.data as FiscalYearDTO;
  },

  create: async (data: FiscalYearDTO): Promise<FiscalYearDTO> => {
    const response = await api.post('/api/v1/finance/fiscal-years', data);
    if (!response.success) throw new Error(response.message || 'Failed to create fiscal year');
    return response.data as FiscalYearDTO;
  },

  update: async (id: number | string, data: FiscalYearDTO): Promise<FiscalYearDTO> => {
    const response = await api.put(`/api/v1/finance/fiscal-years/${id}`, data);
    if (!response.success) throw new Error(response.message || 'Failed to update fiscal year');
    return response.data as FiscalYearDTO;
  },

  delete: async (id: number | string): Promise<void> => {
    const response = await api.delete(`/api/v1/finance/fiscal-years/${id}`);
    if (!response.success) throw new Error(response.message || 'Failed to delete fiscal year');
  },
};

export async function fetchFiscalYearsList(params: {
  page?: number;
  limit?: number;
  search?: string;
} = {}): Promise<{ data: FiscalYearData[]; total: number }> {
  const dtos = await FiscalYearService.getAll();
  const search = (params.search || "").trim().toLowerCase();
  const filtered = search
    ? dtos.filter((d) =>
        [d.yearCode, d.startDate, d.endDate].some((s) => String(s).toLowerCase().includes(search)),
      )
    : dtos;

  const page = params.page || 1;
  const limit = params.limit || 10;
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  return {
    data: paged.map(mapDtoToFiscalYearData),
    total: filtered.length,
  };
}

export async function getFiscalYearFormDataById(id: number | string): Promise<FiscalYearFormData> {
  const dto = await FiscalYearService.getById(id);
  return mapDtoToFormData(dto);
}

export async function saveFiscalYear(formData: FiscalYearFormData, id?: number | string | null): Promise<FiscalYearDTO> {
  const dto = mapFormDataToDto(formData);
  if (id) {
    return await FiscalYearService.update(id, dto);
  }
  return await FiscalYearService.create(dto);
}

export async function deleteFiscalYearById(id: number | string): Promise<void> {
  await FiscalYearService.delete(id);
}

