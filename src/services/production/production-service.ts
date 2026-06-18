export type ManufacturingOrderStatus = "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface ManufacturingOrderFormData {
  id?: number;
  orderNo: string;
  orderDate: string;
  finishedGoodId: string;
  bomId: string;
  productionWarehouseId: string;
  plannedQuantity: number;
  producedQuantity: number;
  status: ManufacturingOrderStatus;
}

export const productionSelectOptions = {
  finishedGoods: [
    { value: "SFG-100", label: "Pizza Dough (SFG)" },
    { value: "SFG-101", label: "Tomato Sauce (SFG)" },
    { value: "FG-201", label: "Margherita Pizza (FG)" },
  ],
  boms: [
    { value: "BOM-1", label: "Dough Recipe v1" },
    { value: "BOM-2", label: "Sauce Recipe v2" },
    { value: "BOM-3", label: "Margherita Assembly" },
  ],
  warehouses: [
    { value: "WH-3", label: "Main Kitchen" },
    { value: "WH-4", label: "Prep Kitchen" },
  ],
  status: [
    { value: "PLANNED", label: "Planned" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
  ]
};

export const emptyManufacturingFormData = (): ManufacturingOrderFormData => ({
  orderNo: `MFG-${Math.floor(Math.random() * 10000)}`,
  orderDate: new Date().toISOString().split('T')[0],
  finishedGoodId: "",
  bomId: "",
  productionWarehouseId: "WH-3",
  plannedQuantity: 1,
  producedQuantity: 0,
  status: "PLANNED",
});

export const findManufacturingFormData = (id: string | null): ManufacturingOrderFormData => {
  if (!id) return emptyManufacturingFormData();
  return {
    ...emptyManufacturingFormData(),
    id: Number(id),
    orderNo: `MFG-${id}`,
    finishedGoodId: "SFG-100",
    bomId: "BOM-1",
    plannedQuantity: 50,
    producedQuantity: 50,
    status: "COMPLETED"
  };
};
