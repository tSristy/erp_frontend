export type ManageMode = "create" | "edit" | "view";

export type CompanyRecord = {
  id: number;
  code: string;
  name: string;
  shortName: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  country: string;
  division: string;
  district: string;
  city: string;
  zipCode: string;
  address: string;
  taxNumber: string;
  vatNumber: string;
  tradeLicenseNo: string;
  currencyCode: string;
  timezone: string;
  languageCode: string;
  logoUrl: string;
  active: boolean;
  startDate: string;
  endDate: string;
};

export type BranchRecord = {
  id: number;
  code: string;
  name: string;
  shortName: string;
  branchType: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  active: boolean;
  headOffice: boolean;
  company: string;
};

export type LocationRecord = {
  id: number;
  code: string;
  name: string;
  type: string;
  active: boolean;
  pickable: boolean;
  receivable: boolean;
  dispatchable: boolean;
  quarantine: boolean;
  damageLocation: boolean;
  returnLocation: boolean;
  sequenceNo: string;
  maxWeight: string;
  maxVolume: string;
  currentCapacity: string;
  remarks: string;
  parent: string;
};

export type WarehouseRecord = {
  id: number;
  code: string;
  name: string;
  shortName: string;
  type: string;
  warehouseCategory: string;
  displayOrder: string;
  active: boolean;
  defaultWarehouse: boolean;
  allowNegativeStock: boolean;
  batchManaged: boolean;
  serialManaged: boolean;
  binManaged: boolean;
  quarantineEnabled: boolean;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  zipCode: string;
  address: string;
  latitude: string;
  longitude: string;
  effectiveFrom: string;
  effectiveTo: string;
  remarks: string;
  branch: string;
  inventoryAccount: string;
  cogsAccount: string;
  salesRevenueAccount: string;
  salesReturnAccount: string;
  wipAccount: string;
};

export const companyRecords: CompanyRecord[] = [
  {
    id: 1,
    code: "COMP-001",
    name: "Technobangla Limited",
    shortName: "TBL",
    email: "info@technobangla.com",
    phone: "+880 2 55001234",
    mobile: "+880 1711000001",
    website: "https://technobangla.com",
    country: "Bangladesh",
    division: "Dhaka",
    district: "Dhaka",
    city: "Dhaka",
    zipCode: "1212",
    address: "Banani, Dhaka, Bangladesh",
    taxNumber: "TAX-1001",
    vatNumber: "VAT-2001",
    tradeLicenseNo: "TL-3001",
    currencyCode: "BDT",
    timezone: "Asia/Dhaka",
    languageCode: "en",
    logoUrl: "https://cdn.example.com/tbl.png",
    active: true,
    startDate: "2025-01-01",
    endDate: "",
  },
  {
    id: 2,
    code: "COMP-002",
    name: "Technobangla Retail",
    shortName: "TBR",
    email: "retail@technobangla.com",
    phone: "+880 2 55004321",
    mobile: "+880 1711000002",
    website: "https://retail.technobangla.com",
    country: "Bangladesh",
    division: "Dhaka",
    district: "Gazipur",
    city: "Tongi",
    zipCode: "1711",
    address: "Tongi Industrial Area, Gazipur",
    taxNumber: "TAX-1002",
    vatNumber: "VAT-2002",
    tradeLicenseNo: "TL-3002",
    currencyCode: "BDT",
    timezone: "Asia/Dhaka",
    languageCode: "bn",
    logoUrl: "https://cdn.example.com/tbr.png",
    active: true,
    startDate: "2025-02-01",
    endDate: "",
  },
  {
    id: 3,
    code: "COMP-003",
    name: "Technobangla Distribution",
    shortName: "TBD",
    email: "distribution@technobangla.com",
    phone: "+880 31 660099",
    mobile: "+880 1711000003",
    website: "https://distribution.technobangla.com",
    country: "Bangladesh",
    division: "Chattogram",
    district: "Chattogram",
    city: "Chattogram",
    zipCode: "4100",
    address: "Port Connecting Road, Chattogram",
    taxNumber: "TAX-1003",
    vatNumber: "VAT-2003",
    tradeLicenseNo: "TL-3003",
    currencyCode: "BDT",
    timezone: "Asia/Dhaka",
    languageCode: "en",
    logoUrl: "https://cdn.example.com/tbd.png",
    active: false,
    startDate: "2025-03-01",
    endDate: "2025-12-31",
  },
];

export const branchRecords: BranchRecord[] = [
  {
    id: 1,
    code: "BR-001",
    name: "Dhaka Head Office",
    shortName: "DHK-HO",
    branchType: "Head Office",
    email: "dhaka@technobangla.com",
    phone: "+880 2 9876543",
    country: "Bangladesh",
    city: "Dhaka",
    zipCode: "1212",
    address: "Banani, Dhaka",
    active: true,
    headOffice: true,
    company: "Technobangla Limited",
  },
  {
    id: 2,
    code: "BR-002",
    name: "Gazipur Factory Branch",
    shortName: "GZP-F",
    branchType: "Factory",
    email: "gazipur@technobangla.com",
    phone: "+880 2 9988776",
    country: "Bangladesh",
    city: "Gazipur",
    zipCode: "1704",
    address: "Board Bazar, Gazipur",
    active: true,
    headOffice: false,
    company: "Technobangla Retail",
  },
  {
    id: 3,
    code: "BR-003",
    name: "Chattogram Branch",
    shortName: "CTG-B",
    branchType: "Regional Office",
    email: "ctg@technobangla.com",
    phone: "+880 31 445566",
    country: "Bangladesh",
    city: "Chattogram",
    zipCode: "4100",
    address: "Agrabad, Chattogram",
    active: false,
    headOffice: false,
    company: "Technobangla Distribution",
  },
];

export const locationRecords: LocationRecord[] = [
  {
    id: 1,
    code: "LOC-001",
    name: "Main Zone",
    type: "ZONE",
    active: true,
    pickable: true,
    receivable: true,
    dispatchable: true,
    quarantine: false,
    damageLocation: false,
    returnLocation: false,
    sequenceNo: "10",
    maxWeight: "2500",
    maxVolume: "1200",
    currentCapacity: "520",
    remarks: "Primary inbound and outbound handling zone.",
    parent: "",
  },
  {
    id: 2,
    code: "LOC-002",
    name: "Finished Goods Rack A",
    type: "RACK",
    active: true,
    pickable: true,
    receivable: false,
    dispatchable: true,
    quarantine: false,
    damageLocation: false,
    returnLocation: false,
    sequenceNo: "20",
    maxWeight: "800",
    maxVolume: "340",
    currentCapacity: "190",
    remarks: "Finished goods ready for dispatch.",
    parent: "Main Zone",
  },
  {
    id: 3,
    code: "LOC-003",
    name: "Damage Bay",
    type: "BIN",
    active: true,
    pickable: false,
    receivable: true,
    dispatchable: false,
    quarantine: true,
    damageLocation: true,
    returnLocation: false,
    sequenceNo: "30",
    maxWeight: "300",
    maxVolume: "100",
    currentCapacity: "40",
    remarks: "Restricted for damaged inventory review.",
    parent: "Main Zone",
  },
];

export const warehouseRecords: WarehouseRecord[] = [
  {
    id: 1,
    code: "WH-001",
    name: "Central Warehouse",
    shortName: "CWH",
    type: "CENTRAL",
    warehouseCategory: "FINISHED_GOODS",
    displayOrder: "1",
    active: true,
    defaultWarehouse: true,
    allowNegativeStock: false,
    batchManaged: true,
    serialManaged: false,
    binManaged: true,
    quarantineEnabled: true,
    contactPerson: "Rahim Uddin",
    email: "warehouse@technobangla.com",
    phone: "+880 2 55443322",
    country: "Bangladesh",
    city: "Dhaka",
    zipCode: "1212",
    address: "Tejgaon Industrial Area, Dhaka",
    latitude: "23.7680",
    longitude: "90.3970",
    effectiveFrom: "2025-01-01",
    effectiveTo: "",
    remarks: "Primary national stock point.",
    branch: "Dhaka Head Office",
    inventoryAccount: "Inventory Control",
    cogsAccount: "Cost of Goods Sold",
    salesRevenueAccount: "Sales Revenue",
    salesReturnAccount: "Sales Return",
    wipAccount: "Work in Progress",
  },
  {
    id: 2,
    code: "WH-002",
    name: "Factory Warehouse",
    shortName: "FWH",
    type: "FACTORY",
    warehouseCategory: "RAW",
    displayOrder: "2",
    active: true,
    defaultWarehouse: false,
    allowNegativeStock: false,
    batchManaged: true,
    serialManaged: true,
    binManaged: true,
    quarantineEnabled: false,
    contactPerson: "Nasima Akter",
    email: "factory.wh@technobangla.com",
    phone: "+880 2 66554433",
    country: "Bangladesh",
    city: "Gazipur",
    zipCode: "1704",
    address: "Board Bazar, Gazipur",
    latitude: "24.0023",
    longitude: "90.4203",
    effectiveFrom: "2025-02-01",
    effectiveTo: "",
    remarks: "Raw material and production issue stock.",
    branch: "Gazipur Factory Branch",
    inventoryAccount: "Inventory Control",
    cogsAccount: "Cost of Goods Sold",
    salesRevenueAccount: "Sales Revenue",
    salesReturnAccount: "Sales Return",
    wipAccount: "Work in Progress",
  },
  {
    id: 3,
    code: "WH-003",
    name: "Transit Warehouse",
    shortName: "TWH",
    type: "TRANSIT",
    warehouseCategory: "RETURNS",
    displayOrder: "3",
    active: false,
    defaultWarehouse: false,
    allowNegativeStock: true,
    batchManaged: false,
    serialManaged: false,
    binManaged: false,
    quarantineEnabled: false,
    contactPerson: "Sabbir Hossain",
    email: "transit.wh@technobangla.com",
    phone: "+880 31 223344",
    country: "Bangladesh",
    city: "Chattogram",
    zipCode: "4100",
    address: "Port Access Road, Chattogram",
    latitude: "22.3350",
    longitude: "91.8320",
    effectiveFrom: "2025-03-01",
    effectiveTo: "2025-12-31",
    remarks: "Temporary stock staging for delivery handoff.",
    branch: "Chattogram Branch",
    inventoryAccount: "Inventory Control",
    cogsAccount: "Cost of Goods Sold",
    salesRevenueAccount: "Sales Revenue",
    salesReturnAccount: "Sales Return",
    wipAccount: "Work in Progress",
  },
];

export const locationTypes = ["ZONE", "AISLE", "RACK", "SHELF", "BIN"];
export const warehouseTypes = [
  "CENTRAL",
  "FACTORY",
  "DISTRIBUTION",
  "TRANSIT",
  "RETAIL",
];
export const warehouseCategories = ["RAW", "FINISHED_GOODS", "DAMAGE", "RETURNS"];
export const accountOptions = [
  "Inventory Control",
  "Cost of Goods Sold",
  "Sales Revenue",
  "Sales Return",
  "Work in Progress",
];

export function resolveManageMode(value: string | null): ManageMode {
  if (value === "edit" || value === "view") {
    return value;
  }

  return "create";
}
