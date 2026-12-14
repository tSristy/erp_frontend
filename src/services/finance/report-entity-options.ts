import { api } from '@/utils/api.service';
import { fetchAccounts } from '@/services/finance/account-service';
import { fetchBusinessPartners } from '@/services/inventory/business-partner-service';
import { fetchEmployees } from '@/services/hr/employee-service';
import type { ReportOption } from '@/components/forms/finance/ReportSearchSelect';

const dimensionPaths: Record<string, string> = {
  PROJECT: '/api/v1/finance/projects',
  LOAN: '/api/v1/finance/loans',
  INTERNAL_ORDER: '/api/v1/finance/internal-orders',
  LETTER_OF_CREDIT: '/api/v1/inventory/letters-of-credit',
  COST_CENTER: '/api/v1/finance/cost-centers',
  PROFIT_CENTER: '/api/v1/finance/profit-centers',
};

function unique(options: ReportOption[]): ReportOption[] {
  return Array.from(new Map(options.filter(o => o.value).map(o => [o.value, o])).values());
}

async function paged<T>(fetchPage: (page: number) => Promise<{ data: T[]; total: number }>): Promise<T[]> {
  const result: T[] = [];
  for (let page = 1; page <= 40; page++) {
    const response = await fetchPage(page);
    const rows = Array.isArray(response.data) ? response.data : [];
    result.push(...rows);
    if (rows.length === 0 || (response.total > 0 && result.length >= response.total) || (rows.length < 200 && (!response.total || response.total <= result.length))) break;
    // Never silently pretend a truncated entity listing is complete.
    if (page === 40) throw new Error('Entity list is too large. Refine the backend query or increase server-side paging support.');
  }
  return result;
}

export async function getReportEntityOptions(type: string): Promise<ReportOption[]> {
  if (type === 'GL') {
    const rows = await paged<{ code: string; name: string; accountType?: string }>(page => fetchAccounts({ page, limit: 200 }));
    return unique(rows.map(r => ({ value: String(r.code || ''), label: `${r.code} — ${r.name}`, description: String(r.accountType || '') })));
  }
  if (type === 'CUSTOMER' || type === 'VENDOR') {
    const rows = await paged(page => fetchBusinessPartners({ page, limit: 200, role: type }));
    return unique(rows.filter(r => {
      const role = String(r.role || '').toUpperCase();
      return role === type || role === 'BOTH' || role.split(/[\s,;|]+/).includes(type);
    }).map(r => ({ value: String(r.code || ''), label: `${r.name} (${r.code})`, description: r.phone || r.mobile || '' })));
  }
  if (type === 'EMPLOYEE') {
    const rows = await paged(page => fetchEmployees({ page, limit: 200 }));
    return unique(rows.map(r => ({ value: String(r.employeeCode || ''), label: `${r.fullName} (${r.employeeCode})`, description: [r.designation, r.department].filter(Boolean).join(' · ') })));
  }
  const path = dimensionPaths[type];
  if (!path) return [];
  const res = await api.get(path, { params: { size: 1000, limit: 1000 } });
  if (!res.success) throw new Error(res.message || `Failed to load ${type} entities`);
  const payload = res.data;
  const rows = Array.isArray(payload) ? payload : Array.isArray(payload?.content) ? payload.content : Array.isArray(payload?.data) ? payload.data : [];
  return unique(rows.map((r: any) => {
    const code = r.code ?? r.projectCode ?? r.loanNumber ?? r.internalOrderCode ?? r.lcNumber ?? r.costCenterCode ?? r.profitCenterCode;
    const name = r.name ?? r.projectName ?? r.description ?? r.title ?? code;
    return { value: String(code ?? ''), label: `${name || ''} (${code || ''})` };
  }));
}
