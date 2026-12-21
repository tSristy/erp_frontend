import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";

export interface ProductRecord {
  id: string | number;
  sku: string;
  code?: string;
  name: string;
  productType: string;
  category?: string;
  categoryId?: string | number | null;
  brand?: string;
  brandId?: string | number | null;
  baseUom: string;
  baseUomId?: string | number | null;
  costingMethod: string;
  inventoryItem: boolean;
  purchasable: boolean;
  saleable: boolean;
  active: boolean;
  isSerialManaged?: boolean;
  price?: string | number;
  wholesalePrice?: string | number;
  costPrice?: string | number;
  vatRate?: string | number;
  warehouse?: string;
  warehouseId?: string | number | null;
}

export interface ProductPriceFormData {
  id?: number;
  priceType: string;
  currency: string;
  price: string;
  validFrom: string;
  validTo: string;
  isVatInclusive?: boolean;
}

export interface ProductSupplierFormData {
  id?: number;
  supplier: string;
  supplierSku: string;
  costPrice: string;
  leadTimeDays: string;
}

export interface ProductTaxFormData {
  id?: number;
  tax: string;
}

export interface ProductImageFormData {
  id?: number;
  imageUrl: string;
  isPrimary: boolean;
}

export interface ProductAttributeValueFormData {
  id?: number;
  attribute: string;
  value: string;
}

export interface ProductVariantFormData {
  id?: number;
  sku: string;
  barcode: string;
  attributesJson: string;
  active: boolean;
}

export interface ProductUomConversionFormData {
  id?: number;
  fromUom: string;
  toUom: string;
  conversionFactor: string;
}

export interface ProductBundleFormData {
  id?: number;
  childProduct: string;
  quantity: string;
}

export interface ProductFormData {
  sku: string;
  name: string;
  productType: string;
  category: string;
  brand: string;
  baseUom: string;
  costingMethod: string;
  isBatchManaged: boolean;
  isSerialManaged: boolean;
  inventoryItem: boolean;
  purchasable: boolean;
  saleable: boolean;
  active: boolean;
  inventoryAccount: string;
  cogsAccount: string;
  salesAccount: string;
  vatRate?: number | string;
  isVatInclusive?: boolean;

  prices: ProductPriceFormData[];
  suppliers: ProductSupplierFormData[];
  taxes: ProductTaxFormData[];
  images: ProductImageFormData[];
  attributes: ProductAttributeValueFormData[];
  variants: ProductVariantFormData[];
  uomConversions: ProductUomConversionFormData[];
  bundles: ProductBundleFormData[];
}

export interface ProductPricePayload {
  id?: number;
  priceType?: string;
  currency?: string;
  price?: number;
  validFrom?: string | null;
  validTo?: string | null;
  isVatInclusive?: boolean;
}

export interface ProductSupplierPayload {
  id?: number;
  supplier?: { id: number };
  supplierSku?: string;
  costPrice?: number;
  leadTimeDays?: number;
}

export interface ProductTaxPayload {
  id?: number;
  tax?: { id: number };
}

export interface ProductImagePayload {
  id?: number;
  imageUrl?: string;
  isPrimary?: boolean;
}

export interface ProductAttributeValuePayload {
  id?: number;
  attribute?: { id: number };
  value?: string;
}

export interface ProductVariantPayload {
  id?: number;
  sku?: string;
  barcode?: string;
  attributesJson?: string;
  active?: boolean;
}

export interface ProductUomConversionPayload {
  id?: number;
  fromUom?: { id: number };
  toUom?: { id: number };
  conversionFactor?: number;
}

export interface ProductBundlePayload {
  id?: number;
  childProduct?: { id: number };
  quantity?: number;
}

export interface ProductPayload {
  sku: string;
  code: string;
  name: string;
  productType?: string;
  category?: { id: number };
  brand?: { id: number };
  baseUom?: { id: number };
  costingMethod?: string;
  isBatchManaged: boolean;
  isSerialManaged: boolean;
  inventoryItem: boolean;
  purchasable: boolean;
  saleable: boolean;
  active: boolean;
  inventoryAccount?: string;
  cogsAccount?: string;
  salesAccount?: string;

  prices?: ProductPricePayload[];
  suppliers?: ProductSupplierPayload[];
  taxes?: ProductTaxPayload[];
  images?: ProductImagePayload[];
  attributes?: ProductAttributeValuePayload[];
  variants?: ProductVariantPayload[];
  uomConversions?: ProductUomConversionPayload[];
  bundles?: ProductBundlePayload[];
}

export type ProductListResponse = InventoryListResponse<ProductRecord>;
export type ProductOption = InventorySelectOption;
