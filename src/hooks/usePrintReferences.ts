"use client";

import { useEffect, useState } from "react";
import { getProductById } from "@/services/inventory/product-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { getWarehouseById } from "@/services/organizations/warehouse-service";
import { getAccountById } from "@/services/finance/account-service";
import { getCostCenterById } from "@/services/finance/cost-center-service";
import { asPrintRecord, displayText, emptyPrintLookups, printReferenceFields, referenceId, type PrintLookups } from "@/utils/print-document";

function findIds(row: Record<string, unknown>, keys: string[], ids: Set<string>) {
  keys.forEach(key => {
    const id = referenceId(row[key]);
    if (id) ids.add(id);
  });
}

// BusinessPartner's existing API exposes get-by-CODE and paginated list (no assumed get-by-ID endpoint).
// Only the read-only master list is used here. A repeated page ends the loop safely.
async function loadPartners(ids: Set<string>): Promise<{names: Record<string, string>; details: PrintLookups["partnerDetails"]}> {
  const found: Record<string, string> = {};
  const details: PrintLookups["partnerDetails"] = {};
  const seenRecords = new Set<string>();
  for (let page = 0; page < 100 && Object.keys(found).length < ids.size; page++) {
    const response = await fetchBusinessPartners({ page, limit: 250 });
    let newRecords = 0;
    for (const partner of response.data) {
      const id = referenceId(partner.id);
      const uniqueKey = id || partner.code;
      if (uniqueKey && !seenRecords.has(uniqueKey)) { seenRecords.add(uniqueKey); newRecords++; }
      if (id && ids.has(id) && displayText(partner.name)) {
        found[id] = partner.name;
        details[id] = { vatNumber: partner.vatNumber || "", address: [partner.addressLine, partner.city, partner.country].filter(Boolean).join(", ") };
      }
    }
    if (newRecords === 0) break;
    if (!response.data.length || (page > 0 && response.total > 0 && seenRecords.size >= response.total)) break;
  }
  return { names: found, details };
}

export function usePrintReferences(data: unknown) {
  const [lookups, setLookups] = useState<PrintLookups>(emptyPrintLookups);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!data) { setLookups(emptyPrintLookups); setLoading(false); return; }
    const doc = asPrintRecord(data);
    const rows = Array.isArray(doc.details) ? doc.details : Array.isArray(doc.lines) ? doc.lines : [];
    const productIds = new Set<string>();
    const partnerIds = new Set<string>();
    const warehouseIds = new Set<string>();
    const accountIds = new Set<string>();
    const costCenterIds = new Set<string>();
    findIds(doc, printReferenceFields.partnerKeys, partnerIds);
    findIds(doc, printReferenceFields.warehouseKeys, warehouseIds);
    rows.forEach(row => {
      const r = asPrintRecord(row);
      findIds(r, printReferenceFields.productKeys, productIds);
      findIds(r, ["account", "accountId"], accountIds);
      findIds(r, ["costCenter", "costCenterId"], costCenterIds);
    });

    let active = true;
    setLoading(true);
    const next: PrintLookups = { products: {}, productSkus: {}, partners: {}, partnerDetails: {}, warehouses: {}, accounts: {}, costCenters: {} };
    const tasks: Promise<unknown>[] = [];
    productIds.forEach(id => tasks.push(getProductById(id).then(p => {
      if (displayText(p.name)) next.products[id] = p.name;
      // Reuse the same product detail response for print-only master SKU display.
      if (displayText(p.sku)) next.productSkus[id] = p.sku;
    }).catch(() => undefined)));
    warehouseIds.forEach(id => tasks.push(getWarehouseById(id).then(w => {
      if (displayText(w.name)) next.warehouses[id] = w.name;
    }).catch(() => undefined)));
    accountIds.forEach(id => tasks.push(getAccountById(id).then(a => {
      const label = displayText(a?.name ?? a?.accountName);
      if (label) next.accounts[id] = label;
    }).catch(() => undefined)));
    costCenterIds.forEach(id => tasks.push(getCostCenterById(id).then(c => {
      const label = displayText(c?.name ?? c?.costCenterName);
      if (label) next.costCenters[id] = label;
    }).catch(() => undefined)));
    if (partnerIds.size) tasks.push(loadPartners(partnerIds).then(partners => { next.partners = partners.names; next.partnerDetails = partners.details; }).catch(() => undefined));

    Promise.all(tasks).then(() => {
      if (active) setLookups(next);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [data]);

  return { lookups, loading };
}
