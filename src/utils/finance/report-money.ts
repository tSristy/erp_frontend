export function formatReportMoney(amount: number | null | undefined, currencyCode: string): string {
  const value = Number(amount ?? 0);
  const safeValue = Number.isFinite(value) ? value : 0;
  const code = currencyCode.trim().toUpperCase();
  if (code) {
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeValue);
    } catch { /* Invalid company currency: show neutral amount instead of USD. */ }
  }
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeValue);
}
