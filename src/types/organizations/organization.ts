export interface CompanyRecord {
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
}

export interface BranchRecord {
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
}

export interface LocationRecord {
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
}

export interface WarehouseRecord {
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
}

export interface OrganizationListResponse<T> {
  data: T[];
  total: number;
}
