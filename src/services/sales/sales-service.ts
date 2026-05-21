import type {
  DeliveryNoteData,
  DeliveryNoteFormData,
  DeliveryNoteListResponse,
  SalesInvoiceData,
  SalesInvoiceFormData,
  SalesInvoiceListResponse,
  SalesListResponse,
  SalesOrderData,
  SalesOrderFormData,
  SalesOrderListResponse,
  SalesQuotationData,
  SalesQuotationFormData,
  SalesQuotationListResponse,
  SalesSelectOption,
} from "@/types/sales/sales";

type FetchParams = {
  page: number;
  limit: number;
  search?: string;
};

export const salesSelectOptions: Record<string, SalesSelectOption[]> = {
  customers: [
    { value: "CUST-TECHNO", label: "Techno Retail Ltd.", meta: "Primary customer" },
    { value: "CUST-NORTH", label: "North Bengal Traders", meta: "Wholesale customer" },
    { value: "CUST-DHAKA", label: "Dhaka Enterprise", meta: "Corporate customer" },
  ],
  warehouses: [
    { value: "MAIN-WH", label: "Main Warehouse", meta: "Central stock" },
    { value: "DHK-STORE", label: "Dhaka Store", meta: "Retail stock" },
    { value: "CTG-WH", label: "Chattogram Warehouse", meta: "Regional stock" },
  ],
  products: [
    { value: "PRD-LAPTOP", label: "Business Laptop", meta: "SKU: LAP-001" },
    { value: "PRD-PRINTER", label: "Office Printer", meta: "SKU: PRT-002" },
    { value: "PRD-ROUTER", label: "Network Router", meta: "SKU: NET-003" },
  ],
  salesOrders: [
    { value: "SO-2026-0001", label: "SO-2026-0001", meta: "Techno Retail Ltd." },
    { value: "SO-2026-0002", label: "SO-2026-0002", meta: "North Bengal Traders" },
  ],
  referenceOrders: [
    { value: "SO-2026-0001", label: "SO-2026-0001", meta: "Original sales order" },
    { value: "SO-2026-0002", label: "SO-2026-0002", meta: "Original sales order" },
  ],
  salesOrderDetails: [
    { value: "SOD-1", label: "SO-2026-0001 / Business Laptop", meta: "Remaining: 10" },
    { value: "SOD-2", label: "SO-2026-0001 / Office Printer", meta: "Remaining: 5" },
    { value: "SOD-3", label: "SO-2026-0002 / Network Router", meta: "Remaining: 20" },
  ],
  deliveryNotes: [
    { value: "DN-2026-0001", label: "DN-2026-0001", meta: "SO-2026-0001" },
    { value: "DN-2026-0002", label: "DN-2026-0002", meta: "SO-2026-0002" },
  ],
  deliveryNoteDetails: [
    { value: "DND-1", label: "DN-2026-0001 / Business Laptop", meta: "Delivered: 10" },
    { value: "DND-2", label: "DN-2026-0001 / Office Printer", meta: "Delivered: 5" },
    { value: "DND-3", label: "DN-2026-0002 / Network Router", meta: "Delivered: 20" },
  ],
  batches: [
    { value: "BATCH-001", label: "BATCH-001", meta: "Main Warehouse" },
    { value: "BATCH-002", label: "BATCH-002", meta: "Dhaka Store" },
    { value: "BATCH-003", label: "BATCH-003", meta: "Chattogram Warehouse" },
  ],
};

// Start - Temporary sales static list data for frontend testing.
// Replace these arrays with ERP backend API calls when sales endpoints are ready.
const salesQuotationSeed: SalesQuotationData[] = [
  {
    id: 1,
    quotationNo: "SQ-2026-0001",
    quotationDate: "2026-05-12",
    validUntil: "2026-06-12",
    customer: "Techno Retail Ltd.",
    warehouse: "Main Warehouse",
    status: "SENT",
    totalAmount: 245000,
  },
  {
    id: 2,
    quotationNo: "SQ-2026-0002",
    quotationDate: "2026-05-14",
    validUntil: "2026-06-14",
    customer: "North Bengal Traders",
    warehouse: "Dhaka Store",
    status: "DRAFT",
    totalAmount: 87500,
  },
];

const salesOrderSeed: SalesOrderData[] = [
  {
    id: 1,
    orderNo: "SO-2026-0001",
    orderDate: "2026-05-15",
    customer: "Techno Retail Ltd.",
    warehouse: "Main Warehouse",
    status: "CONFIRMED",
    orderType: "STANDARD",
    referenceOrder: "",
    totalAmount: 245000,
  },
  {
    id: 2,
    orderNo: "SO-2026-0002",
    orderDate: "2026-05-16",
    customer: "North Bengal Traders",
    warehouse: "Dhaka Store",
    status: "DRAFT",
    orderType: "STANDARD",
    referenceOrder: "",
    totalAmount: 87500,
  },
];

const deliveryNoteSeed: DeliveryNoteData[] = [
  {
    id: 1,
    deliveryNo: "DN-2026-0001",
    deliveryDate: "2026-05-17",
    salesOrder: "SO-2026-0001",
    customer: "Techno Retail Ltd.",
    warehouse: "Main Warehouse",
    status: "SHIPPED",
    deliveryType: "OUTBOUND",
  },
  {
    id: 2,
    deliveryNo: "DN-2026-0002",
    deliveryDate: "2026-05-18",
    salesOrder: "SO-2026-0002",
    customer: "North Bengal Traders",
    warehouse: "Dhaka Store",
    status: "DRAFT",
    deliveryType: "OUTBOUND",
  },
];

const salesInvoiceSeed: SalesInvoiceData[] = [
  {
    id: 1,
    invoiceNo: "SI-2026-0001",
    invoiceDate: "2026-05-18",
    dueDate: "2026-06-18",
    deliveryNote: "DN-2026-0001",
    customer: "Techno Retail Ltd.",
    warehouse: "Main Warehouse",
    status: "POSTED",
    invoiceType: "INVOICE",
    totalAmount: 245000,
  },
  {
    id: 2,
    invoiceNo: "SI-2026-0002",
    invoiceDate: "2026-05-19",
    dueDate: "2026-06-19",
    deliveryNote: "DN-2026-0002",
    customer: "North Bengal Traders",
    warehouse: "Dhaka Store",
    status: "DRAFT",
    invoiceType: "INVOICE",
    totalAmount: 87500,
  },
];
// End - Temporary sales static list data for frontend testing.

// Start - Temporary sales manage form data for frontend testing.
// Replace with find-by-id ERP API calls when backend endpoints are ready.
export const emptySalesQuotationFormData: SalesQuotationFormData = {
  quotationNo: "",
  quotationDate: "",
  validUntil: "",
  status: "DRAFT",
  customer: "",
  warehouse: "",
  totalAmount: 0,
  details: [createSalesQuotationDetail(1)],
};

const salesQuotationFormSeed: Record<string, SalesQuotationFormData> = {
  "1": {
    quotationNo: "SQ-2026-0001",
    quotationDate: "2026-05-12",
    validUntil: "2026-06-12",
    status: "SENT",
    customer: "CUST-TECHNO",
    warehouse: "MAIN-WH",
    totalAmount: 245000,
    details: [
      { id: 1, product: "PRD-LAPTOP", quantity: 10, orderedQuantity: 0, unitPrice: 22000, lineTotal: 220000 },
      { id: 2, product: "PRD-PRINTER", quantity: 5, orderedQuantity: 0, unitPrice: 5000, lineTotal: 25000 },
    ],
  },
  "2": {
    quotationNo: "SQ-2026-0002",
    quotationDate: "2026-05-14",
    validUntil: "2026-06-14",
    status: "DRAFT",
    customer: "CUST-NORTH",
    warehouse: "DHK-STORE",
    totalAmount: 87500,
    details: [{ id: 1, product: "PRD-ROUTER", quantity: 25, orderedQuantity: 0, unitPrice: 3500, lineTotal: 87500 }],
  },
};

export const emptySalesOrderFormData: SalesOrderFormData = {
  orderNo: "",
  orderDate: "",
  status: "DRAFT",
  customer: "",
  warehouse: "",
  totalAmount: 0,
  orderType: "STANDARD",
  referenceOrder: "",
  details: [createSalesOrderDetail(1)],
};

const salesOrderFormSeed: Record<string, SalesOrderFormData> = {
  "1": {
    orderNo: "SO-2026-0001",
    orderDate: "2026-05-15",
    status: "CONFIRMED",
    customer: "CUST-TECHNO",
    warehouse: "MAIN-WH",
    totalAmount: 245000,
    orderType: "STANDARD",
    referenceOrder: "",
    details: [
      { id: 1, product: "PRD-LAPTOP", quantity: 10, shippedQuantity: 0, returnedQuantity: 0, unitPrice: 22000, lineTotal: 220000 },
      { id: 2, product: "PRD-PRINTER", quantity: 5, shippedQuantity: 0, returnedQuantity: 0, unitPrice: 5000, lineTotal: 25000 },
    ],
  },
  "2": {
    orderNo: "SO-2026-0002",
    orderDate: "2026-05-16",
    status: "DRAFT",
    customer: "CUST-NORTH",
    warehouse: "DHK-STORE",
    totalAmount: 87500,
    orderType: "STANDARD",
    referenceOrder: "",
    details: [{ id: 1, product: "PRD-ROUTER", quantity: 25, shippedQuantity: 0, returnedQuantity: 0, unitPrice: 3500, lineTotal: 87500 }],
  },
};

export const emptyDeliveryNoteFormData: DeliveryNoteFormData = {
  deliveryNo: "",
  deliveryDate: "",
  status: "DRAFT",
  salesOrder: "",
  customer: "",
  warehouse: "",
  deliveryType: "OUTBOUND",
  details: [createDeliveryNoteDetail(1)],
};

const deliveryNoteFormSeed: Record<string, DeliveryNoteFormData> = {
  "1": {
    deliveryNo: "DN-2026-0001",
    deliveryDate: "2026-05-17",
    status: "SHIPPED",
    salesOrder: "SO-2026-0001",
    customer: "CUST-TECHNO",
    warehouse: "MAIN-WH",
    deliveryType: "OUTBOUND",
    details: [
      {
        id: 1,
        salesOrderDetail: "SOD-1",
        product: "PRD-LAPTOP",
        quantity: 10,
        invoicedQuantity: 0,
        unitCost: 18000,
        batch: "BATCH-001",
        serialNumbers: ["SN-1001", "SN-1002"],
      },
      {
        id: 2,
        salesOrderDetail: "SOD-2",
        product: "PRD-PRINTER",
        quantity: 5,
        invoicedQuantity: 0,
        unitCost: 4200,
        batch: "BATCH-002",
        serialNumbers: [],
      },
    ],
  },
};

export const emptySalesInvoiceFormData: SalesInvoiceFormData = {
  invoiceNo: "",
  invoiceDate: "",
  dueDate: "",
  status: "DRAFT",
  deliveryNote: "",
  customer: "",
  warehouse: "",
  totalAmount: 0,
  invoiceType: "INVOICE",
  details: [createSalesInvoiceDetail(1)],
};

const salesInvoiceFormSeed: Record<string, SalesInvoiceFormData> = {
  "1": {
    invoiceNo: "SI-2026-0001",
    invoiceDate: "2026-05-18",
    dueDate: "2026-06-18",
    status: "POSTED",
    deliveryNote: "DN-2026-0001",
    customer: "CUST-TECHNO",
    warehouse: "MAIN-WH",
    totalAmount: 245000,
    invoiceType: "INVOICE",
    details: [
      { id: 1, deliveryNoteDetail: "DND-1", product: "PRD-LAPTOP", quantity: 10, unitPrice: 22000, lineTotal: 220000 },
      { id: 2, deliveryNoteDetail: "DND-2", product: "PRD-PRINTER", quantity: 5, unitPrice: 5000, lineTotal: 25000 },
    ],
  },
};
// End - Temporary sales manage form data for frontend testing.

export async function fetchSalesQuotations(params: FetchParams): Promise<SalesQuotationListResponse> {
  return filterAndPaginate(salesQuotationSeed, params, ["quotationNo", "customer", "warehouse", "status"]);
}

export async function fetchSalesOrders(params: FetchParams): Promise<SalesOrderListResponse> {
  return filterAndPaginate(salesOrderSeed, params, ["orderNo", "customer", "warehouse", "status", "orderType"]);
}

export async function fetchDeliveryNotes(params: FetchParams): Promise<DeliveryNoteListResponse> {
  return filterAndPaginate(deliveryNoteSeed, params, ["deliveryNo", "salesOrder", "customer", "warehouse", "status", "deliveryType"]);
}

export async function fetchSalesInvoices(params: FetchParams): Promise<SalesInvoiceListResponse> {
  return filterAndPaginate(salesInvoiceSeed, params, ["invoiceNo", "deliveryNote", "customer", "warehouse", "status", "invoiceType"]);
}

export function findSalesQuotationFormData(id: string | null): SalesQuotationFormData {
  return cloneSalesQuotationFormData(id ? salesQuotationFormSeed[id] ?? emptySalesQuotationFormData : emptySalesQuotationFormData);
}

export function findSalesOrderFormData(id: string | null): SalesOrderFormData {
  return cloneSalesOrderFormData(id ? salesOrderFormSeed[id] ?? emptySalesOrderFormData : emptySalesOrderFormData);
}

export function findDeliveryNoteFormData(id: string | null): DeliveryNoteFormData {
  return cloneDeliveryNoteFormData(id ? deliveryNoteFormSeed[id] ?? emptyDeliveryNoteFormData : emptyDeliveryNoteFormData);
}

export function findSalesInvoiceFormData(id: string | null): SalesInvoiceFormData {
  return cloneSalesInvoiceFormData(id ? salesInvoiceFormSeed[id] ?? emptySalesInvoiceFormData : emptySalesInvoiceFormData);
}

export function createSalesQuotationDetail(id: number) {
  return { id, product: "", quantity: 0, orderedQuantity: 0, unitPrice: 0, lineTotal: 0 };
}

export function createSalesOrderDetail(id: number) {
  return { id, product: "", quantity: 0, shippedQuantity: 0, returnedQuantity: 0, unitPrice: 0, lineTotal: 0 };
}

export function createDeliveryNoteDetail(id: number) {
  return { id, salesOrderDetail: "", product: "", quantity: 0, invoicedQuantity: 0, unitCost: 0, batch: "", serialNumbers: [] };
}

export function createSalesInvoiceDetail(id: number) {
  return { id, deliveryNoteDetail: "", product: "", quantity: 0, unitPrice: 0, lineTotal: 0 };
}

function filterAndPaginate<T extends { id: number }>(
  records: T[],
  params: FetchParams,
  searchKeys: Array<keyof T>,
): Promise<SalesListResponse<T>> {
  const search = params.search?.trim().toLowerCase() ?? "";
  const filtered = search
    ? records.filter((record) =>
        searchKeys.some((key) => String(record[key]).toLowerCase().includes(search)),
      )
    : records;

  const start = (params.page - 1) * params.limit;
  const end = start + params.limit;

  return Promise.resolve({
    data: filtered.slice(start, end),
    total: filtered.length,
  });
}

function cloneSalesQuotationFormData(data: SalesQuotationFormData): SalesQuotationFormData {
  return { ...data, details: data.details.map((detail) => ({ ...detail })) };
}

function cloneSalesOrderFormData(data: SalesOrderFormData): SalesOrderFormData {
  return { ...data, details: data.details.map((detail) => ({ ...detail })) };
}

function cloneDeliveryNoteFormData(
  data: DeliveryNoteFormData,
): DeliveryNoteFormData {
  return {
    ...data,
    details: data.details.map((detail) => ({
      ...detail,
      serialNumbers: [...detail.serialNumbers],
    })),
  };
}

function cloneSalesInvoiceFormData(data: SalesInvoiceFormData): SalesInvoiceFormData {
  return { ...data, details: data.details.map((detail) => ({ ...detail })) };
}
