import { formatReportMoney } from './report-money';

export type FinancePrintable = {
  title: string;
  company: string;
  companyCode?: string;
  currencyCode: string;
  period: string;
  selection?: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  numericColumns?: number[];
};

const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char));

export function moneyCell(value: number | null | undefined, code: string) { return formatReportMoney(value, code); }

export function openFinancePrintPreview(report: FinancePrintable): boolean {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const numeric = new Set(report.numericColumns || []);
  const headerHtml = report.headers.map((h, i) => `<th class="${numeric.has(i) ? 'right' : ''}">${escapeHtml(h)}</th>`).join('');
  const bodyHtml = report.rows.map(cells => `<tr>${report.headers.map((_, i) => `<td class="${numeric.has(i) ? 'right nowrap' : ''}">${escapeHtml(cells[i])}</td>`).join('')}</tr>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(report.title)}</title><style>
  @page { size: A4 landscape; margin: 13mm 12mm 15mm; }
  *,*:before,*:after{box-sizing:border-box} html,body{margin:0;padding:0;color:#17243b;background:#fff;font-family:Arial,"Noto Sans Bengali",sans-serif;font-size:10px}
  .toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;background:#edf2f8;font-size:13px}
  button{border:0;background:#14213a;color:white;border-radius:8px;padding:10px 16px;cursor:pointer;font-weight:bold}
  .sheet{width:100%;padding:10px 0} .head{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #15243e;padding-bottom:13px;margin-bottom:14px}
  .company{font-size:16px;font-weight:800;letter-spacing:.15px}.sub{font-size:10px;color:#607087;margin-top:4px}.report{text-align:right}.report h1{font-size:18px;margin:0 0 7px}.meta{margin-bottom:13px;display:flex;flex-wrap:wrap;gap:10px;color:#475569}
  .meta span{background:#f3f6fa;border:1px solid #e2e8f0;border-radius:4px;padding:5px 8px}
  table{border-collapse:collapse;width:100%;table-layout:auto}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th{background:#ecf1f7;font-size:9px;text-align:left;color:#28384b;font-weight:800;border-bottom:1px solid #9da9b8;padding:9px 7px}td{font-size:10px;border-bottom:1px solid #e5eaf0;padding:8px 7px;overflow-wrap:anywhere;vertical-align:top}.right{text-align:right}.nowrap{white-space:nowrap}tbody tr:nth-child(even){background:#fafbfc}
  footer{margin-top:18px;padding-top:9px;border-top:1px solid #dce3ec;font-size:9px;color:#64748b;text-align:center}
  @media print{.toolbar{display:none!important}.sheet{padding:0} body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  @media screen{body{background:#e8edf3}.sheet{max-width:1150px;min-height:600px;margin:18px auto;padding:30px 36px;background:#fff;box-shadow:0 3px 26px #22344b18}}
  </style></head><body>
  <div class="toolbar"><span>Finance Report · A4 landscape · To download PDF: Print → Destination: Save as PDF</span><button onclick="window.print()">Print / Save PDF</button></div>
  <main class="sheet"><div class="head"><div><div class="company">${escapeHtml(report.company)}</div>${report.companyCode ? `<div class="sub">Company: ${escapeHtml(report.companyCode)}</div>` : ''}</div><div class="report"><h1>${escapeHtml(report.title)}</h1><div class="sub">Finance Reports</div></div></div>
  <div class="meta"><span>Period: ${escapeHtml(report.period)}</span>${report.selection ? `<span>Selection: ${escapeHtml(report.selection)}</span>` : ''}<span>Currency: ${escapeHtml(report.currencyCode || 'Not available')}</span></div>
  <table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>
  <footer>Generated from NexERP finance reports · ${escapeHtml(new Date().toLocaleString('en-GB'))}</footer></main>
  </body></html>`;
  popup.document.open(); popup.document.write(html); popup.document.close();
  popup.focus();
  return true;
}
