import React from "react";
import { Plus, X } from "lucide-react";

export type DiscountDetailFormData = {
  id: number;
  apiId?: number | string;
  discountName: string;
  discountAmount: number;
};

type DiscountsManagerProps = {
  discounts: DiscountDetailFormData[];
  disabled: boolean;
  onChange: (discounts: DiscountDetailFormData[]) => void;
};

export default function DiscountsManager({ discounts, disabled, onChange }: DiscountsManagerProps) {
  const handleAdd = () => {
    onChange([...discounts, { id: Date.now(), discountName: "", discountAmount: 0 }]);
  };

  const handleRemove = (id: number) => {
    onChange(discounts.filter((d) => d.id !== id));
  };

  const handleChange = (id: number, field: "discountName" | "discountAmount", value: string | number) => {
    onChange(
      discounts.map((d) =>
        d.id === id ? { ...d, [field]: value } : d
      )
    );
  };

  const totalDiscount = discounts.reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);

  return (
    <div className="space-y-2 mt-1">
      {discounts.map((discount) => (
        <div key={discount.id} className="flex items-center gap-2">
          <input
            type="text"
            disabled={disabled}
            value={discount.discountName}
            onChange={(e) => handleChange(discount.id, "discountName", e.target.value)}
            placeholder="Discount Name"
            className="flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-accent-blue disabled:opacity-70 disabled:bg-slate-50"
          />
          <input
            type="number"
            disabled={disabled}
            value={discount.discountAmount || ""}
            onChange={(e) => handleChange(discount.id, "discountAmount", Number(e.target.value))}
            placeholder="Amount"
            className="w-24 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-sm outline-none focus:border-accent-blue disabled:opacity-70 disabled:bg-slate-50"
          />
          {!disabled && (
            <button
              type="button"
              onClick={() => handleRemove(discount.id)}
              className="text-slate-400 hover:text-red-500 transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}

      {!disabled && (
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-accent-blue hover:text-blue-700 transition-colors pt-1"
        >
          <Plus size={14} /> Add Discount
        </button>
      )}

      {discounts.length > 0 && (
        <div className="text-right text-xs font-bold text-slate-500 pt-2 border-t border-slate-100 mt-2">
          Total Discount: <span className="text-slate-800">{totalDiscount.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}
