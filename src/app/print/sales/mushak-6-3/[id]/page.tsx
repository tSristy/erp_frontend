"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Printer, X, RefreshCw, FileText } from "lucide-react";
import { getSalesInvoice } from "@/services/sales/sales-invoice-service";
import { getCompanyById } from "@/services/organizations/company-service";
import { getWarehouseById } from "@/services/organizations/warehouse-service";
import { getCurrentCompanyId } from "@/utils/company-context";
import { usePrintReferences } from "@/hooks/usePrintReferences";
import { printProductName, printPartyName, referenceId, printNumber } from "@/utils/print-document";
import type { SalesInvoiceFormData } from "@/types/sales/sales-invoice";
import type { CompanyFormData } from "@/types/organizations/company";
import type { WarehouseFormData } from "@/types/organizations/warehouse";

// Helper function to format date
const formatDate = (dateStr?: string) => {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

// Helper for number formatting
const formatNumber = (num: number, decimals = 2) => {
  return Number(num || 0).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

// Number to Bengali / English words
function numberToWords(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded <= 0) return "Zero Taka Only";

  const singleDigits = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertLessThanOneThousand(n: number): string {
    let str = "";
    if (n >= 100) {
      str += singleDigits[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + " ";
      n %= 10;
    } else if (n >= 10) {
      str += teens[n - 10] + " ";
      n = 0;
    }
    if (n > 0) {
      str += singleDigits[n] + " ";
    }
    return str.trim();
  }

  let crore = Math.floor(rounded / 10000000);
  let remainder = rounded % 10000000;
  let lakh = Math.floor(remainder / 100000);
  remainder = remainder % 100000;
  let thousand = Math.floor(remainder / 1000);
  remainder = remainder % 1000;
  let hundred = remainder;

  let words = "";
  if (crore > 0) words += convertLessThanOneThousand(crore) + " Crore ";
  if (lakh > 0) words += convertLessThanOneThousand(lakh) + " Lakh ";
  if (thousand > 0) words += convertLessThanOneThousand(thousand) + " Thousand ";
  if (hundred > 0) words += convertLessThanOneThousand(hundred) + " ";

  return words.trim() + " Taka Only";
}

export default function Mushak63PrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<SalesInvoiceFormData | null>(null);
  const [company, setCompany] = useState<CompanyFormData | null>(null);
  const [warehouse, setWarehouse] = useState<WarehouseFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [vehicleNo, setVehicleNo] = useState<string>("—");
  const { lookups, loading: referencesLoading } = usePrintReferences(data);

  useEffect(() => {
    if (!id) return;

    async function loadData() {
      try {
        setLoading(true);
        const invoiceData = await getSalesInvoice(id);
        setData(invoiceData);

        if (invoiceData.warehouse) {
          try {
            const wh = await getWarehouseById(invoiceData.warehouse);
            setWarehouse(wh);
          } catch (whErr) {
            console.warn("Could not load warehouse details", whErr);
          }
        }

        const companyId = getCurrentCompanyId();
        if (companyId) {
          try {
            const comp = await getCompanyById(companyId);
            setCompany(comp);
          } catch (e) {
            console.warn("Could not load company details", e);
          }
        }
      } catch (err) {
        console.error("Error loading invoice for Mushak 6.3", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  useEffect(() => {
    const handleBeforePrint = () => {
      document.title = "";
    };
    const handleAfterPrint = () => {
      document.title = data?.invoiceNo ? `Mushak-6.3-${data.invoiceNo}` : "Mushak-6.3";
    };

    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("afterprint", handleAfterPrint);

    return () => {
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [data?.invoiceNo]);

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = "";
    if (!company?.name || referencesLoading) return;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-10 font-sans">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-6 shadow-md text-slate-700">
          <RefreshCw className="h-5 w-5 animate-spin text-emerald-600" />
          <span className="font-semibold text-sm">Generating Mushak 6.3 (কর চালানপত্র)...</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-10 font-sans">
        <div className="rounded-2xl bg-white p-8 shadow-md text-center">
          <p className="text-red-500 font-bold mb-4">Sales Invoice not found.</p>
          <button
            onClick={() => window.close()}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold"
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  // Calculate row amounts
  const items = data.details || [];
  const calculatedRows = items.map((item, idx) => {
    const qty = printNumber(item.quantity) ?? 0;
    const rawPrice = printNumber(item.unitPrice) ?? 0;
    const lineDiscount = (item.discounts || []).reduce((s, d) => s + (printNumber(d.discountAmount) ?? 0), 0);
    const grossTotal = Math.max(0, qty * rawPrice - lineDiscount);

    // VAT Rate and VAT Inclusive status directly from DB record per item
    const itemVatRate =
      item.vatRate !== undefined && item.vatRate !== null
        ? (printNumber(item.vatRate) ?? 15)
        : 15;

    const itemIsVatInclusive = Boolean(item.isVatInclusive);

    let baseValue = grossTotal;
    let vatAmount = 0;
    const rateDecimal = itemVatRate / 100;

    if (itemIsVatInclusive) {
      vatAmount = rateDecimal > 0 ? grossTotal * (rateDecimal / (1 + rateDecimal)) : 0;
      baseValue = grossTotal - vatAmount;
    } else {
      vatAmount = grossTotal * rateDecimal;
    }

    if (
      item.vatTotal !== undefined &&
      item.vatTotal !== null &&
      (printNumber(item.vatTotal) ?? 0) > 0
    ) {
      vatAmount = printNumber(item.vatTotal) ?? 0;
      if (itemIsVatInclusive) {
        baseValue = grossTotal - vatAmount;
      }
    }

    const sdRate = 0;
    const sdAmount = 0;
    const totalWithTaxes = baseValue + sdAmount + vatAmount;
    const effectiveUnitPrice = qty > 0 ? baseValue / qty : rawPrice;

    return {
      sl: idx + 1,
      name: printProductName(item, lookups),
      sku: lookups.productSkus[referenceId(item.product)] || "",
      variant: item.variantSku || "",
      uom: "Pcs (একক)",
      quantity: qty,
      unitPrice: effectiveUnitPrice,
      totalPrice: baseValue,
      sdRate: sdRate,
      sdAmount: sdAmount,
      vatRate: itemVatRate,
      vatAmount: vatAmount,
      totalWithTaxes: totalWithTaxes,
    };
  });

  const totalBaseValue = calculatedRows.reduce((sum, r) => sum + r.totalPrice, 0);
  const totalSdAmount = calculatedRows.reduce((sum, r) => sum + r.sdAmount, 0);
  const totalVatAmount = calculatedRows.reduce((sum, r) => sum + r.vatAmount, 0);
  const grandTotal = totalBaseValue + totalSdAmount + totalVatAmount;

  const companyName = company?.name || "Company details unavailable";
  // Prioritize Warehouse VAT/BIN number and issue address over Company central defaults
  const sellerBin =
    warehouse?.vatNumber ||
    data.warehouseVatNumber ||
    company?.vatNumber ||
    "—";
  const sellerAddress =
    warehouse?.address ||
    data.warehouseAddress ||
    company?.address ||
    [company?.city, company?.country].filter(Boolean).join(", ") ||
    "—";
  const customerName = printPartyName(data, "customer", lookups);
  const customerId = referenceId(data.customerId ?? data.customer);
  const customerBin = (customerId && lookups.partnerDetails[customerId]?.vatNumber) || "প্রযোজ্য নহে (N/A)";
  const customerAddress = (customerId && lookups.partnerDetails[customerId]?.address) || "—";
  const invoiceNo = data.invoiceNo || `SI-${id}`;
  const invoiceDate = formatDate(data.invoiceDate);
  const currentTime = "—"; // No invoice-time field is returned by the current mapped API contract.

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white flex justify-center py-8 print:py-0 print:p-0 print:m-0 font-sans text-slate-900">
      {/* Suppress browser print header (date, title) and footer (URL, page numbers) */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @page {
              size: auto;
              margin: 0mm !important;
            }
            /* Scope the column sizing and print typography to Mushak 6.3 only. */
            .mushak63-table {
              width: 100%;
              table-layout: fixed;
              border-collapse: collapse;
              font-size: 9px;
            }
            .mushak63-table th {
              padding: 5px 3px;
              line-height: 1.35;
              text-align: center;
              vertical-align: middle;
              white-space: normal;
              word-break: normal;
              overflow-wrap: break-word;
            }
            .mushak63-table th:nth-child(2) { text-align: left; }
            .mushak63-table td {
              padding: 7px 3px;
              line-height: 1.35;
              vertical-align: middle;
            }
            .mushak63-table .mushak63-number {
              font-size: 9px;
              font-variant-numeric: tabular-nums;
              white-space: normal;
              overflow-wrap: anywhere;
              padding-left: 2px;
              padding-right: 2px;
            }
            .mushak63-table .mushak63-total td { padding: 8px 3px; }
            .mushak63-table .mushak63-total .mushak63-number { font-size: 9px; }
            @media print {
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .mushak63-table thead { display: table-header-group; }
              .mushak63-table tr { break-inside: avoid; page-break-inside: avoid; }
            }
          `,
        }}
      />

      {/* Floating Action Header (Hidden in Print) */}
      <div className="fixed top-4 right-6 flex items-center gap-3 print:hidden z-50 bg-white/95 backdrop-blur-sm border border-slate-200 px-4 py-2.5 rounded-2xl shadow-xl">
        <a
          href={`/print/sales/invoice/${id}`}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
          title="Switch to Standard Invoice Print"
        >
          <FileText size={14} />
          Standard Invoice
        </a>

        <button
          onClick={handlePrint}
          disabled={!company?.name || referencesLoading}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded-xl shadow-md transition-all hover:scale-105 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          title="Print Mushak 6.3 Document"
        >
          <Printer size={15} />
          Print
        </button>

        <button
          onClick={() => window.close()}
          className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-xl transition-all hover:scale-105 flex items-center justify-center cursor-pointer"
          title="Close Window"
        >
          <X size={16} />
        </button>
      </div>

      {/* A4 Document Container */}
      <div className="w-[210mm] min-h-[297mm] bg-white shadow-2xl print:shadow-none p-10 print:p-6 print:m-0 print:w-full print:min-h-0 relative flex flex-col text-slate-900 border border-slate-200 print:border-none text-[12px] leading-snug">
        {!company?.name && <div className="mb-3 border border-amber-400 bg-amber-50 p-2 text-amber-900 text-xs font-semibold">Company master data could not be loaded. Printing is disabled to prevent incorrect seller information.</div>}
        {referencesLoading && <div className="mb-3 text-xs text-slate-500 print:hidden">Resolving product and customer names...</div>}
        {/* NBR Official Header */}
        <div className="text-center pb-2 mb-3 border-b border-slate-900">
          <p className="font-semibold text-slate-800 text-[13px]">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</p>
          <p className="text-[12px] font-medium text-slate-600">জাতীয় রাজস্ব বোর্ড</p>
          <h1 className="text-lg font-black text-slate-900 mt-1 uppercase tracking-wider">কর চালানপত্র</h1>
          <p className="text-[10px] text-slate-500 font-serif">[ বিধি ৪০ এর উপ-বিধি (১) এর দফা (গ) ও দফা (চ) দ্রষ্টব্য ]</p>
          <div className="inline-block mt-1 px-3 py-0.5 border border-slate-900 font-black text-xs uppercase tracking-widest bg-slate-50">
            মূসক-৬.৩ / MUSHAK-6.3
          </div>
        </div>

        {/* Company and Buyer Information Box */}
        <div className="grid grid-cols-2 gap-4 border border-slate-900 p-3 mb-3 bg-slate-50/40 rounded-sm">
          {/* Left Column: Registered Person & Buyer */}
          <div className="space-y-1.5 pr-2 border-r border-slate-300">
            <div>
              <span className="font-bold text-slate-700">নিবন্ধিত ব্যক্তির নাম: </span>
              <span className="font-bold text-slate-950 uppercase">{companyName}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">নিবন্ধিত ব্যক্তির বিআইএন (BIN): </span>
              <span className="font-mono font-bold text-slate-900 tracking-wider">{sellerBin}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">চালানপত্র ইস্যুর ঠিকানা: </span>
              <span className="text-slate-800">{sellerAddress}</span>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="font-bold text-slate-700">ক্রেতার নাম: </span>
              <span className="font-bold text-slate-950 uppercase">{customerName}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">ক্রেতার বিআইএন (BIN): </span>
              <span className="font-mono text-slate-800">{customerBin}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">ক্রেতার ঠিকানা: </span>
              <span className="text-slate-800">{customerAddress}</span>
            </div>
          </div>

          {/* Right Column: Invoice Details */}
          <div className="space-y-1.5 pl-2">
            <div>
              <span className="font-bold text-slate-700">চালানপত্র নম্বর: </span>
              <span className="font-mono font-black text-slate-950 text-[13px]">{invoiceNo}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">ইস্যুর তারিখ: </span>
              <span className="font-mono font-semibold text-slate-900">{invoiceDate}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">ইস্যুর সময়: </span>
              <span className="font-mono text-slate-800">{currentTime}</span>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="font-bold text-slate-700">সরবরাহের গন্তব্যস্থল: </span>
              <span className="text-slate-800">{data.warehouseName || customerAddress}</span>
            </div>
            {data.deliveryNoteNo && (
              <div>
                <span className="font-bold text-slate-700">চালান সূত্র / ডেলিভারি নোট: </span>
                <span className="font-mono text-slate-800">{data.deliveryNoteNo}</span>
              </div>
            )}
            <div>
              <span className="font-bold text-slate-700">যানবাহন প্রকৃতি ও নম্বর: </span>
              <span className="text-slate-800">{vehicleNo}</span>
            </div>
          </div>
        </div>

        {/* Official 11-Column NBR Table */}
        <div className="w-full overflow-x-auto print:overflow-visible flex-1">
          <table className="mushak63-table w-full table-fixed border-collapse border border-slate-900 text-[9px] leading-tight">
            {/* Fixed, balanced 11-column layout. No competing th width utility classes. */}
            <colgroup>
              <col style={{ width: "6%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "7%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "11%" }} />
            </colgroup>
            <thead>
              <tr className="bg-slate-100 text-slate-900 border-b border-slate-900 text-center font-bold">
                <th className="border border-slate-900">ক্রমিক<br/>(১)</th>
                <th className="border border-slate-900">পণ্য বা সেবার বর্ণনা<br/>(প্রযোজ্য ক্ষেত্রে ব্র্যান্ড নামসহ)<br/>(২)</th>
                <th className="border border-slate-900">সরবরাহের<br/>একক<br/>(৩)</th>
                <th className="border border-slate-900">পরিমাণ<br/>(৪)</th>
                <th className="border border-slate-900">একক মূল্য¹<br/>(টাকায়)<br/>(৫)</th>
                <th className="border border-slate-900">মোট মূল্য<br/>(টাকায়)<br/>(৬)</th>
                <th className="border border-slate-900">সম্পূরক শুল্কের<br/>হার<br/>(৭)</th>
                <th className="border border-slate-900">সম্পূরক শুল্কের<br/>পরিমাণ (টাকায়)<br/>(৮)</th>
                <th className="border border-slate-900">মূসক হার<br/>(%)<br/>(৯)</th>
                <th className="border border-slate-900">মূসক এর পরিমাণ<br/>(টাকায়)<br/>(১০)</th>
                <th className="border border-slate-900">সকল প্রকার শুল্ক ও করসহ<br/>মূল্য (টাকায়)<br/>(১১)</th>
              </tr>
            </thead>
            <tbody>
              {calculatedRows.map((row) => (
                <tr key={row.sl} className="border-b border-slate-300 hover:bg-slate-50/50">
                  <td className="border border-slate-900 p-1.5 text-center font-mono">{row.sl}</td>
                  <td className="border border-slate-900 p-1.5 text-left font-medium text-slate-950 align-middle">
                    <div className="whitespace-normal break-words leading-snug">{row.name}</div>
                    {row.sku && (
                      <div className="mt-1 font-mono text-[9px] font-normal text-slate-600 break-all">
                        <span className="font-semibold">SKU:</span> {row.sku}
                      </div>
                    )}
                    {row.variant && row.variant !== row.sku && (
                      <div className="mt-0.5 font-mono text-[9px] font-normal text-slate-500 break-all">
                        Variant SKU: {row.variant}
                      </div>
                    )}
                  </td>
                  <td className="border border-slate-900 p-1.5 text-center text-slate-600">{row.uom}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono font-medium">{row.quantity}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono">{formatNumber(row.unitPrice)}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono font-semibold">{formatNumber(row.totalPrice)}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono text-slate-500">{row.sdRate}%</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono text-slate-500">{formatNumber(row.sdAmount)}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono font-semibold text-emerald-800">{row.vatRate}%</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono font-semibold text-emerald-900">{formatNumber(row.vatAmount)}</td>
                  <td className="mushak63-number border border-slate-900 p-1.5 text-right font-mono font-bold text-slate-950">{formatNumber(row.totalWithTaxes)}</td>
                </tr>
              ))}

              {/* Total Row */}
              <tr className="mushak63-total bg-slate-100/80 font-black border-t-2 border-slate-900 text-[11px]">
                <td colSpan={5} className="border border-slate-900 p-2 text-right uppercase tracking-wider">
                  সর্বমোট (Total):
                </td>
                <td className="mushak63-number border border-slate-900 p-2 text-right font-mono font-bold text-slate-900">
                  {formatNumber(totalBaseValue)}
                </td>
                <td className="border border-slate-900 p-2 text-center text-slate-400">—</td>
                <td className="mushak63-number border border-slate-900 p-2 text-right font-mono text-slate-600">
                  {formatNumber(totalSdAmount)}
                </td>
                <td className="border border-slate-900 p-2 text-center text-slate-400">—</td>
                <td className="mushak63-number border border-slate-900 p-2 text-right font-mono font-bold text-emerald-900">
                  {formatNumber(totalVatAmount)}
                </td>
                <td className="mushak63-number border border-slate-900 p-2 text-right font-mono font-black text-slate-950 text-[12px]">
                  {formatNumber(grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* In Words & Notes */}
        <div className="mt-4 p-2.5 border border-slate-300 bg-slate-50/50 rounded-sm">
          <p className="font-semibold text-slate-800">
            কথায় (In Words): <span className="font-bold text-slate-950 italic">{numberToWords(grandTotal)}</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1 font-serif">
            ¹ একক মূল্য সম্পূরক শুল্ক ও মূসক ব্যতীত বা ভিত্তি মূল্য।
          </p>
        </div>

        {/* Footer Disclaimers & Signatures */}
        <div className="mt-14 pt-4 border-t border-slate-200">
          <div className="flex justify-between items-end mb-6">
            <div className="text-center w-56">
              <div className="border-b border-slate-800 h-10 mb-1"></div>
              <p className="font-bold text-slate-800 text-[11px]">গ্রহীতার স্বাক্ষর ও সিল</p>
              <p className="text-[10px] text-slate-500">Receiver&apos;s Signature &amp; Seal</p>
            </div>

            <div className="text-center w-64">
              <div className="border-b border-slate-800 h-10 mb-1"></div>
              <p className="font-bold text-slate-900 text-[11px]">দায়িত্বপ্রাপ্ত ব্যক্তির স্বাক্ষর ও সিল</p>
              <p className="text-[10px] text-slate-500">Authorized Officer&apos;s Signature &amp; Seal</p>
              <p className="text-[9px] text-slate-400 mt-0.5">পদবী: ব্যবস্থাপক (হিসাব ও মূসক)</p>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-500 border-t border-slate-200 pt-2 font-serif">
            * বিশেষ দ্রষ্টব্য: উৎসে কর্তনযোগ্য সরবরাহের ক্ষেত্রে এই চালানপত্রটি উৎসে মূসক কর্তনের সনদপত্র হিসেবে বিবেচিত হইবে না।
          </div>
        </div>
      </div>
    </div>
  );
}
