import type {
  InventoryListResponse,
  InventorySelectOption,
  AttributeData,
  BatchData,
  BrandData,
  CategoryData,
  CostHeadData,
  TaxData,
  UnitOfMeasureData,
  VendorDetailData,
  BusinessPartnerData,
  ProductData,
  PurchaseOrderData,
  StockReclassificationData,
  StockTransferData,
  AttributeFormData,
  BatchFormData,
  BrandFormData,
  CategoryFormData,
  CostHeadFormData,
  TaxFormData,
  UnitOfMeasureFormData,
  VendorDetailFormData,
  BusinessPartnerFormData,
  ProductFormData,
  PurchaseOrderFormData,
  StockReclassificationFormData,
  StockTransferFormData,
  PurchaseOrderDetailFormData,
  PurchaseOrderDetailCostFormData,
  StockReclassificationDetailFormData,
  StockTransferDetailFormData
} from "@/types/inventory/inventory";

// Define extra fields for PurchaseOrderFormData that we need
export interface PurchaseOrderFormDataExtended extends PurchaseOrderFormData {
  currency?: string;
  exchangeRate?: string;
  letterOfCredit?: string;
}

type FetchInventoryParams = { page: number; limit: number; search?: string };


export const inventorySelectOptions: Record<string, InventorySelectOption[]> = {
  partnerTypes: [
    { value: "INDIVIDUAL", label: "Individual" },
    { value: "COMPANY", label: "Company" },
  ],
  roleTypes: [
    { value: "CUSTOMER", label: "Customer" },
    { value: "VENDOR", label: "Vendor" },
    { value: "BOTH", label: "Both (Customer & Vendor)" },
    { value: "SHAREHOLDER", label: "Shareholder" },
    { value: "EMPLOYEE", label: "Employee" },
    { value: "BANK", label: "Bank" },
  ],
  businessPartners: [
    { value: "BP-001", label: "Techno Supplies Ltd", meta: "Vendor" },
    { value: "BP-002", label: "Northwind Traders", meta: "Customer" },
    { value: "BP-003", label: "Global Industrial Co", meta: "Both" },
  ],
  warehouses: [
    { value: "MAIN-WH", label: "Main Warehouse", meta: "Central stock" },
    { value: "DHK-STORE", label: "Dhaka Store", meta: "Retail storage" },
    { value: "CTG-WH", label: "Chattogram Warehouse", meta: "Regional stock" },
  ],
  locations: [
    { value: "A1-R1", label: "Aisle 1 / Rack 1" },
    { value: "A1-R2", label: "Aisle 1 / Rack 2" },
    { value: "B2-R4", label: "Aisle B / Rack 4" },
  ],
  products: [
    { value: "PRD-001", label: "Premium Rice 25kg", meta: "Inventory item" },
    { value: "PRD-002", label: "Cooking Oil 5L", meta: "Inventory item" },
    { value: "PRD-003", label: "Packaging Box", meta: "Consumable" },
  ],
  uoms: [
    { value: "PCS", label: "Pieces" },
    { value: "KG", label: "Kilogram" },
    { value: "LTR", label: "Liter" },
  ],
  costHeads: [
    { value: "FREIGHT", label: "Freight Charge" },
    { value: "DUTY", label: "Customs Duty" },
    { value: "HANDLING", label: "Handling Charge" },
  ],
  taxes: [
    { value: "VAT-15", label: "VAT 15%" },
    { value: "AIT-5", label: "AIT 5%" },
  ],
  categories: [
    { value: "FOOD", label: "Food" },
    { value: "PACKAGING", label: "Packaging" },
    { value: "RAW", label: "Raw Materials" },
  ],
  productTypes: [
    { value: "STOCK", label: "Stock" },
    { value: "SERVICE", label: "Service" },
    { value: "BUNDLE", label: "Bundle" },
  ],
  costingMethods: [
    { value: "AVERAGE", label: "Average" },
    { value: "FIFO", label: "FIFO" },
    { value: "STANDARD", label: "Standard" },
  ],
  poStatus: [
    { value: "DRAFT", label: "Draft" },
    { value: "PENDING", label: "Pending" },
    { value: "APPROVED", label: "Approved" },
  ],
  orderTypes: [
    { value: "STANDARD", label: "Standard" },
    { value: "RETURN", label: "Return" },
    { value: "IMPORT", label: "Import" },
  ],
  transferStatus: [
    { value: "DRAFT", label: "Draft" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
  ],
  costHeadTypes: [
    { value: "INVENTORY", label: "Inventory" },
    { value: "EXPENSE", label: "Expense" },
    { value: "LANDING", label: "Landing Cost" },
  ],
  supplierTypes: [
    { value: "LOCAL", label: "Local" },
    { value: "FOREIGN", label: "Foreign" },
    { value: "SERVICE", label: "Service" },
  ],
};


// Start - Temporary inventory list static data for frontend testing.
// Replace with ERP backend API calls when backend inventory APIs are ready.

const attributeListSeed: AttributeData[] = [{ id: 1, name: "Color" }, { id: 2, name: "Size" }];

const batchListSeed: BatchData[] = [{ id: 1, batchNo: "BCH-001", product: "PRD-001", manufactureDate: "2026-05-01", expiryDate: "2027-05-01", active: true }, { id: 2, batchNo: "BCH-002", product: "PRD-002", manufactureDate: "2026-06-01", expiryDate: "2027-06-01", active: true }];

const brandListSeed: BrandData[] = [{ id: 1, name: "Techno Premium" }, { id: 2, name: "Eastern Goods" }];

const categoryListSeed: CategoryData[] = [{ id: 1, name: "Food", parent: "" }, { id: 2, name: "Packaging", parent: "Raw Materials" }];

const costheadListSeed: CostHeadData[] = [{ id: 1, code: "FREIGHT", name: "Freight Charge", type: "LANDING" }, { id: 2, code: "DUTY", name: "Customs Duty", type: "INVENTORY" }];

const taxListSeed: TaxData[] = [{ id: 1, name: "VAT 15%", rate: "15" }, { id: 2, name: "AIT 5%", rate: "5" }];

const unitofmeasureListSeed: UnitOfMeasureData[] = [{ id: 1, code: "PCS", name: "Pieces", active: true }, { id: 2, code: "KG", name: "Kilogram", active: true }];

const vendordetailListSeed: VendorDetailData[] = [{ id: 1, partner: "Techno Supplies Ltd", leadTimeDays: 7, supplierType: "LOCAL", preferredVendor: true }, { id: 2, partner: "Global Industrial Co", leadTimeDays: 21, supplierType: "FOREIGN", preferredVendor: false }];

const businesspartnerListSeed: BusinessPartnerData[] = [{ id: 1, code: "BP-001", name: "Techno Supplies Ltd", partnerType: "COMPANY", mobile: "+8801711111111", active: true }, { id: 2, code: "BP-002", name: "Northwind Traders", partnerType: "COMPANY", mobile: "+8801722222222", active: true }];

const productListSeed: ProductData[] = [{ id: 1, sku: "PRD-001", name: "Premium Rice 25kg", productType: "STOCK", category: "FOOD", baseUom: "KG", inventoryItem: true }, { id: 2, sku: "PRD-002", name: "Cooking Oil 5L", productType: "STOCK", category: "FOOD", baseUom: "LTR", inventoryItem: true }];

const purchaseorderListSeed: PurchaseOrderData[] = [{ id: 1, poNo: "PO-0001", poDate: "2026-05-13", vendor: "Techno Supplies Ltd", warehouse: "Main Warehouse", status: "Draft", totalAmount: "125000" }, { id: 2, poNo: "PO-0002", poDate: "2026-05-14", vendor: "Global Industrial Co", warehouse: "Dhaka Store", status: "Pending", totalAmount: "85000" }];

const stockreclassificationListSeed: StockReclassificationData[] = [{ id: 1, reclassNo: "RC-0001", reclassDate: "2026-05-13", warehouse: "Main Warehouse", status: "Draft" }, { id: 2, reclassNo: "RC-0002", reclassDate: "2026-05-14", warehouse: "Dhaka Store", status: "Completed" }];

const stocktransferpageListSeed: StockTransferData[] = [{ id: 1, transferNo: "TR-0001", transferDate: "2026-05-13", sourceWarehouse: "Main Warehouse", destinationWarehouse: "Dhaka Store", status: "Draft" }, { id: 2, transferNo: "TR-0002", transferDate: "2026-05-14", sourceWarehouse: "Dhaka Store", destinationWarehouse: "Chattogram Warehouse", status: "Completed" }];

// End - Temporary inventory list static data for frontend testing.


// Start - Temporary inventory form static data for frontend testing.
// Replace with ERP backend API calls when backend inventory APIs are ready.

export const emptyAttributeFormData: AttributeFormData = {
  name: "",
};

export const emptyBatchFormData: BatchFormData = {
  batchNo: "",
  product: "",
  manufactureDate: "",
  expiryDate: "",
  active: true,
};

export const emptyBrandFormData: BrandFormData = {
  name: "",
};

export const emptyCategoryFormData: CategoryFormData = {
  name: "",
  parent: "",
};

export const emptyCostHeadFormData: CostHeadFormData = {
  code: "",
  name: "",
  type: "",
};

export const emptyTaxFormData: TaxFormData = {
  name: "",
  rate: "0",
};

export const emptyUnitOfMeasureFormData: UnitOfMeasureFormData = {
  code: "",
  name: "",
  active: true,
};

export const emptyVendorDetailFormData: VendorDetailFormData = {
  partner: "",
  leadTimeDays: "0",
  supplierType: "",
  preferredVendor: false,
};

export const emptyBusinessPartnerFormData: BusinessPartnerFormData = {
  code: "",
  name: "",
  partnerType: "",
  role: "",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  active: true,
  remarks: "",
  addressType: "",
  country: "",
  city: "",
  zipCode: "",
  addressLine: "",
  isDefault: false,
  creditLimit: "0",
  paymentTermDays: "0",
  currency: "",
  taxNumber: "",
  vatNumber: "",
  bankAccount: "",
  grnClearingAccount: "",
  accountsReceivableAccount: "",
};

export const emptyProductFormData: ProductFormData = {
  sku: "",
  name: "",
  productType: "",
  category: "",
  baseUom: "",
  costingMethod: "",
  isBatchManaged: false,
  isSerialManaged: false,
  inventoryItem: true,
  purchasable: false,
  saleable: false,
  inventoryAccount: "",
  cogsAccount: "",
  salesAccount: "",
  priceType: "",
  currency: "",
  price: "0",
  validFrom: "",
  validTo: "",
  supplier: "",
  supplierSku: "",
  costPrice: "0",
  leadTimeDays: "0",
  warehouse: "",
  quantity: "0",
  reservedQty: "0",
  reorderLevel: "0",
  attribute: "",
  attributeValue: "",
  batchNo: "",
  expiryDate: "",
  serialNo: "",
  imageUrl: "",
  isPrimary: false,
  tax: "",
};

export const emptyPurchaseOrderFormData: PurchaseOrderFormDataExtended = {
  poNo: "",
  poDate: "",
  vendor: "",
  warehouse: "",
  status: "",
  orderType: "",
  expectedDeliveryDate: "",
  workflowInstanceId: "0",
  subTotal: "0",
  totalAmount: "0",
  taxAmount: "0",
  discountAmount: "0",
  netPayableAmount: "0",
  remarks: "",
  currency: "BDT",
  exchangeRate: "1.0",
  letterOfCredit: "",
  details: [createPurchaseOrderDetail(1)],
  costs: [],
};

export const emptyStockReclassificationFormData: StockReclassificationFormData = {
  reclassNo: "",
  reclassDate: "",
  warehouse: "",
  status: "",
  details: [createStockReclassificationDetail(1)],
};

export const emptyStockTransferFormData: StockTransferFormData = {
  transferNo: "",
  transferDate: "",
  sourceWarehouse: "",
  destinationWarehouse: "",
  status: "",
  details: [createStockTransferDetail(1)],
};


const purchaseOrderFormSeed: Record<string, PurchaseOrderFormData> = {
  "1": {
    ...emptyPurchaseOrderFormData,
    poNo: "PO-0001",
    poDate: "2026-05-13",
    vendor: "BP-001",
    warehouse: "MAIN-WH",
    status: "DRAFT",
    orderType: "STANDARD",
    expectedDeliveryDate: "2026-05-20",
    workflowInstanceId: "1001",
    totalAmount: "125000",
    taxAmount: "12000",
    discountAmount: "2500",
    remarks: "Initial purchase order",
    details: [
      {
        id: 1,
        product: "PRD-001",
        variant: "",
        variantId: "",
        orderedQty: "100",
        receivedQty: "0",
        returnedQty: "0",
        unitPrice: "900",
        totalPrice: "90000",
        costs: [{ id: 1, costHead: "FREIGHT", amount: "2500", includedInInventoryCost: true }],
      },
    ],
  },
};

const stockReclassificationFormSeed: Record<string, StockReclassificationFormData> = {
  "1": {
    ...emptyStockReclassificationFormData,
    reclassNo: "RC-0001",
    reclassDate: "2026-05-13",
    warehouse: "MAIN-WH",
    status: "DRAFT",
    details: [
      { id: 1, sourceProduct: "PRD-001", destinationProduct: "PRD-002", sourceQuantity: "10", destinationQuantity: "9", unitCost: "500", lineTotal: "5000" },
    ],
  },
};

const stockTransferFormSeed: Record<string, StockTransferFormData> = {
  "1": {
    ...emptyStockTransferFormData,
    transferNo: "TR-0001",
    transferDate: "2026-05-13",
    sourceWarehouse: "MAIN-WH",
    destinationWarehouse: "DHK-STORE",
    status: "DRAFT",
    details: [
      { id: 1, product: "PRD-001", sourceLocation: "A1-R1", destinationLocation: "A1-R2", quantity: "20", unitCost: "500", lineTotal: "10000" },
    ],
  },
};


// End - Temporary inventory form static data for frontend testing.


export async function fetchAttributes(params: FetchInventoryParams): Promise<InventoryListResponse<AttributeData>> {
  return filterAndPaginate(attributeListSeed, params);
}

export async function fetchBatches(params: FetchInventoryParams): Promise<InventoryListResponse<BatchData>> {
  return filterAndPaginate(batchListSeed, params);
}

export async function fetchBrands(params: FetchInventoryParams): Promise<InventoryListResponse<BrandData>> {
  return filterAndPaginate(brandListSeed, params);
}

export async function fetchCategories(params: FetchInventoryParams): Promise<InventoryListResponse<CategoryData>> {
  return filterAndPaginate(categoryListSeed, params);
}

export async function fetchCostHeads(params: FetchInventoryParams): Promise<InventoryListResponse<CostHeadData>> {
  return filterAndPaginate(costheadListSeed, params);
}

export async function fetchTaxes(params: FetchInventoryParams): Promise<InventoryListResponse<TaxData>> {
  return filterAndPaginate(taxListSeed, params);
}

export async function fetchUnitsOfMeasure(params: FetchInventoryParams): Promise<InventoryListResponse<UnitOfMeasureData>> {
  return filterAndPaginate(unitofmeasureListSeed, params);
}

export async function fetchVendorDetails(params: FetchInventoryParams): Promise<InventoryListResponse<VendorDetailData>> {
  return filterAndPaginate(vendordetailListSeed, params);
}

export async function fetchBusinessPartners(params: FetchInventoryParams): Promise<InventoryListResponse<BusinessPartnerData>> {
  return filterAndPaginate(businesspartnerListSeed, params);
}

export async function fetchProducts(params: FetchInventoryParams): Promise<InventoryListResponse<ProductData>> {
  return filterAndPaginate(productListSeed, params);
}

export async function fetchPurchaseOrders(params: FetchInventoryParams): Promise<InventoryListResponse<PurchaseOrderData>> {
  return filterAndPaginate(purchaseorderListSeed, params);
}

export async function fetchStockReclassifications(params: FetchInventoryParams): Promise<InventoryListResponse<StockReclassificationData>> {
  return filterAndPaginate(stockreclassificationListSeed, params);
}

export async function fetchStockTransfers(params: FetchInventoryParams): Promise<InventoryListResponse<StockTransferData>> {
  return filterAndPaginate(stocktransferpageListSeed, params);
}

export function findAttributeFormData(id: string | null): AttributeFormData {
  return clone(emptyAttributeFormData);
}

export function findBatchFormData(id: string | null): BatchFormData {
  return clone(emptyBatchFormData);
}

export function findBrandFormData(id: string | null): BrandFormData {
  return clone(emptyBrandFormData);
}

export function findCategoryFormData(id: string | null): CategoryFormData {
  return clone(emptyCategoryFormData);
}

export function findCostHeadFormData(id: string | null): CostHeadFormData {
  return clone(emptyCostHeadFormData);
}

export function findTaxFormData(id: string | null): TaxFormData {
  return clone(emptyTaxFormData);
}

export function findUnitOfMeasureFormData(id: string | null): UnitOfMeasureFormData {
  return clone(emptyUnitOfMeasureFormData);
}

export function findVendorDetailFormData(id: string | null): VendorDetailFormData {
  return clone(emptyVendorDetailFormData);
}

export function findBusinessPartnerFormData(id: string | null): BusinessPartnerFormData {
  return clone(emptyBusinessPartnerFormData);
}

export function findProductFormData(id: string | null): ProductFormData {
  return clone(emptyProductFormData);
}

export function findPurchaseOrderFormData(id: string | null): PurchaseOrderFormDataExtended {
  if (!id) return clone(emptyPurchaseOrderFormData);
  const existing = purchaseOrderFormSeed[id];
  return clone(existing ?? emptyPurchaseOrderFormData) as PurchaseOrderFormDataExtended;
}

export function findStockReclassificationFormData(id: string | null): StockReclassificationFormData {
  if (!id) return clone(emptyStockReclassificationFormData);
  const existing = stockReclassificationFormSeed[id];
  return clone(existing ?? emptyStockReclassificationFormData);
}

export function findStockTransferFormData(id: string | null): StockTransferFormData {
  if (!id) return clone(emptyStockTransferFormData);
  const existing = stockTransferFormSeed[id];
  return clone(existing ?? emptyStockTransferFormData);
}


export function createPurchaseOrderDetail(id: number): PurchaseOrderDetailFormData {
  return {
    id: `temp-${id}`,
    product: "",
    variant: "",
    variantId: "",
    orderedQty: "",
    receivedQty: "",
    returnedQty: "",
    unitPrice: "",
    discountAmount: "0",
    totalPrice: "",
    costs: [],
  };
}

export function createPurchaseOrderDetailCost(id: number): PurchaseOrderDetailCostFormData {
  return {
    id,
    costHead: "",
    amount: "0",
    includedInInventoryCost: true,
  };
}

export function createStockReclassificationDetail(id: number): StockReclassificationDetailFormData {
  return {
    id,
    sourceProduct: "",
    destinationProduct: "",
    sourceLocation: "",
    destinationLocation: "",
    sourceQuantity: "0",
    destinationQuantity: "0",
    unitCost: "0",
    lineTotal: "0",
  };
}

export function createStockTransferDetail(id: number): StockTransferDetailFormData {
  return {
    id,
    product: "",
    sourceLocation: "",
    destinationLocation: "",
    quantity: "0",
    unitCost: "0",
    lineTotal: "0",
  };
}

function filterAndPaginate<T extends { id: number }>(
  records: T[],
  params: FetchInventoryParams,
): Promise<InventoryListResponse<T>> {
  const search = params.search?.trim().toLowerCase() ?? "";
  const filtered = search
    ? records.filter((record) =>
        Object.values(record as Record<string, unknown>).some((value) =>
          String(value ?? "").toLowerCase().includes(search),
        ),
      )
    : records;

  const start = (params.page - 1) * params.limit;
  const end = start + params.limit;

  return Promise.resolve({ data: filtered.slice(start, end), total: filtered.length });
}

function clone<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}
