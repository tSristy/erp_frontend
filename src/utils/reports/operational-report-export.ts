/** Shared, browser-side export for generated Inventory/Sales operational reports.
 * Data is supplied by the already successful report fetch; this module never calls an API.
 */
export type OperationalReportField = {
  key: string;
  label: string;
  kind?: "quantity" | "value" | null;
};

export type OperationalReportTotal = {
  key: string;
  label: string;
  value: number;
  kind: "quantity" | "value";
};

export type OperationalReportFilter = { label: string; value: string };

export type OperationalReportExport = {
  section: "Inventory" | "Sales";
  title: string;
  companyName: string;
  companyCode?: string;
  currencyCode?: string;
  generatedAt: string;
  filters: OperationalReportFilter[];
  fields: OperationalReportField[];
  rows: Record<string, unknown>[];
  totals?: OperationalReportTotal[];
};

function htmlEscape(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    };
    return map[char];
  });
}

function rawCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  try { return JSON.stringify(value); } catch { return "[Complex value]"; }
}

function numericDisplay(value: unknown, kind: "quantity" | "value" | null | undefined): string {
  const raw = rawCell(value);
  if (!raw.trim()) return "-";
  if (kind) {
    const number = Number(raw);
    if (Number.isFinite(number)) {
      return number.toLocaleString("en-US", {
        minimumFractionDigits: kind === "value" ? 2 : 0,
        maximumFractionDigits: 2,
      });
    }
  }
  return raw;
}

function csvEscape(value: unknown): string {
  let text = rawCell(value);
  // Excel/LibreOffice formula injection protection for externally supplied report strings.
  // Keep actual negative numbers and numeric strings numeric.
  if (/^[\s\x00-\x1f]*[=+@-]/.test(text) && !/^-\d+(?:\.\d+)?$/.test(text.trim())) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/** All generated rows, not the 20 rows of the screen's current page. */
export function buildOperationalReportCsv(report: OperationalReportExport): string {
  const lines = [report.fields.map((field) => csvEscape(field.label)).join(",")];
  for (const row of report.rows) {
    lines.push(report.fields.map((field) => csvEscape(row[field.key])).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

function cleanFilePart(value: string): string {
  return value.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 90) || "Report";
}

export function downloadOperationalReportCsv(report: OperationalReportExport): void {
  const day = report.generatedAt.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const fileName = `${cleanFilePart(report.section)}_${cleanFilePart(report.title)}_${cleanFilePart(day)}.csv`;
  const csv = buildOperationalReportCsv(report);
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function columnWeight(field: OperationalReportField): number {
  const name = field.key.toLowerCase();
  if (/description|address|remarks|comments|notes/.test(name)) return 2.4;
  if (/productname|customername|vendorname|warehousename|itemname|salespersonname/.test(name)) return 2.0;
  if (/serial|imei|batch|reference|documentnumber/.test(name)) return 1.65;
  if (/code|invoice|date/.test(name)) return 1.2;
  if (/name/.test(name)) return 1.7;
  if (name === "id" || name.endsWith("id")) return 0.8;
  if (field.kind) return 1.35;
  return 1.15;
}

export function buildOperationalReportHtml(report: OperationalReportExport): string {
  const columnCount = report.fields.length;
  const wide = columnCount >= 12;
  const paper = wide ? "A3" : "A4";
  const condensed = columnCount >= 9;
  const weights = report.fields.map(columnWeight);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const widths = weights.map((weight) => (100 * weight / totalWeight).toFixed(3));
  const colgroup = widths.map((width) => `<col style="width:${width}%">`).join("");
  const title = htmlEscape(report.title);
  const section = htmlEscape(report.section);
  const currencyCode = report.currencyCode?.trim() || "Not specified";
  const metadata = [
    ...report.filters.filter((filter) => filter.value.trim()),
    { label: "Records", value: report.rows.length.toLocaleString("en-US") },
    { label: "Currency", value: currencyCode },
  ];
  const chips = metadata.map(({ label, value }) => `<span class="chip"><strong>${htmlEscape(label)}:</strong> ${htmlEscape(value)}</span>`).join("");
  const summary = (report.totals || [])
    .filter((total) => Number.isFinite(total.value))
    .map((total) => `<div class="total-card"><span>${htmlEscape(total.label)}</span><strong>${htmlEscape(numericDisplay(total.value, total.kind))}</strong></div>`)
    .join("");
  const headings = report.fields.map((field) => `<th class="${field.kind ? "right" : ""}">${htmlEscape(field.label)}</th>`).join("");
  const records = report.rows.map((row) => `<tr>${report.fields.map((field) => `<td class="${field.kind ? "right" : ""}">${htmlEscape(numericDisplay(row[field.key], field.kind))}</td>`).join("")}</tr>`).join("");
  const totalsByKey = new Map((report.totals || []).map((total) => [total.key, total]));
  const visibleTotals = report.fields.some((field) => totalsByKey.has(field.key));
  const totalRow = visibleTotals
    ? `<tr class="grand-total">${report.fields.map((field, index) => {
        const total = totalsByKey.get(field.key);
        return `<td class="${field.kind ? "right" : ""}">${total
          ? htmlEscape(numericDisplay(total.value, total.kind))
          : index === 0 ? "Grand Total" : ""}</td>`;
      }).join("")}</tr>`
    : "";
  const emptyRow = `<tr><td class="empty" colspan="${columnCount || 1}">No records found for the selected filters.</td></tr>`;
  const generated = Number.isNaN(Date.parse(report.generatedAt))
    ? report.generatedAt
    : new Date(report.generatedAt).toLocaleString("en-GB");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${section} - ${title}</title>
<style>
@page { size: ${paper} landscape; margin: 13mm 12mm 15mm; }
*, *:before, *:after {box-sizing:border-box}
html,body{margin:0;padding:0;font:10px/1.45 Arial,Helvetica,"Noto Sans Bengali",sans-serif;color:#18263b;background:white}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 22px;background:#e9eef5;border-bottom:1px solid #d8e1ec;font-size:12px}
.toolbar .actions{display:flex;gap:8px;align-items:center}.toolbar button{appearance:none;border:0;border-radius:7px;padding:9px 15px;background:#13233b;color:white;font-weight:700;cursor:pointer}
.toolbar .hint{color:#485b72}
.sheet{width:100%;margin:0 auto;padding:10px 0}
.header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:2px solid #172841;padding:0 0 14px;margin-bottom:12px;break-after:avoid}
.company{font-size:17px;line-height:1.25;font-weight:800;overflow-wrap:anywhere}
.company-code{font-size:10px;color:#65738b;margin-top:3px}
.report-title{text-align:right;min-width:36%}.report-title h1{font-size:19px;line-height:1.24;margin:0 0 5px;font-weight:800;overflow-wrap:anywhere}.report-title p{color:#65738b;margin:0;font-size:10px}
.meta{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:12px;break-after:avoid}.chip{border:1px solid #e0e7f0;background:#f5f7fa;border-radius:4px;padding:4px 7px;color:#425369;font-size:9px}
.chip strong{color:#172841}
.summary{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px;break-after:avoid}.total-card{min-width:110px;flex:1;border:1px solid #e0e6ef;border-radius:5px;padding:7px 9px;background:#f7f9fc}.total-card span{font-size:8px;display:block;color:#5b6b80}.total-card strong{font-size:12px;color:#172841;display:block;margin-top:2px;white-space:nowrap}
.table-wrap{width:100%} table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}
th{background:#edf2f8;color:#21324b;font-size:${condensed ? "8" : "9"}px;line-height:1.35;font-weight:800;text-align:left;border-top:1px solid #aebccc;border-bottom:1px solid #aebccc;padding:${condensed ? "7px 4px" : "8px 6px"};vertical-align:middle;overflow-wrap:anywhere}
td{font-size:${condensed ? "8" : "10"}px;line-height:1.38;border-bottom:1px solid #e2e8ef;padding:${condensed ? "5px 4px" : "6px 6px"};vertical-align:top;overflow-wrap:anywhere;word-break:normal}
tbody tr:nth-child(even){background:#fafbfd}.right{text-align:right;font-variant-numeric:tabular-nums}.grand-total td{font-weight:800;border-top:2px solid #8da0b6;background:#edf2f7;break-inside:avoid}.empty{text-align:center!important;padding:25px 8px;color:#6b7890}
.footer{border-top:1px solid #d9e2ec;padding-top:9px;margin-top:20px;color:#66758b;font-size:9px;text-align:center}
@media screen{body{background:#ecf0f6}.sheet{max-width:${wide ? "1500" : "1120"}px;min-height:450px;margin:22px auto;padding:29px 34px;background:white;box-shadow:0 5px 28px #21334c1c}.toolbar{position:sticky;top:0;z-index:2}}
@media print{.toolbar{display:none!important}.sheet{padding:0;margin:0;max-width:none;min-height:0;box-shadow:none}.footer{break-inside:avoid}}
</style></head><body>
<div class="toolbar"><span class="hint">${section} Report &nbsp;|&nbsp; ${paper} landscape &nbsp;|&nbsp; PDF: Print &rarr; Save as PDF &nbsp;|&nbsp; ${report.rows.length.toLocaleString("en-US")} rows</span><div class="actions"><button id="print-report-btn" type="button">Print / Save PDF</button></div></div>
<main class="sheet"><div class="header"><div><div class="company">${htmlEscape(report.companyName || "NexERP")}</div>${report.companyCode ? `<div class="company-code">${htmlEscape(report.companyCode)}</div>` : ""}</div><div class="report-title"><h1>${title}</h1><p>${section} Reports</p></div></div>
<div class="meta">${chips}</div>${summary ? `<div class="summary">${summary}</div>` : ""}
<div class="table-wrap"><table><colgroup>${colgroup || '<col style="width:100%">'}</colgroup><thead><tr>${headings || "<th>Results</th>"}</tr></thead><tbody>${records || emptyRow}${totalRow}</tbody></table></div>
<div class="footer">NexERP ${section} Reports &nbsp;&bull;&nbsp; Generated ${htmlEscape(generated)} &nbsp;&bull;&nbsp; ${report.rows.length.toLocaleString("en-US")} records</div></main>
</body></html>`;
  return html;
}

export function openOperationalReportPrintPreview(report: OperationalReportExport): boolean {
  // Call this synchronously from the user's click handler so browsers do not block the popup.
  const popup = window.open("", "_blank");
  if (!popup) return false;
  popup.document.open();
  popup.document.write(buildOperationalReportHtml(report));
  popup.document.close();
  popup.document.getElementById("print-report-btn")?.addEventListener("click", () => popup.print());
  popup.focus();
  return true;
}
