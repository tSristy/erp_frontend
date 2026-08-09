"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { getMockRestaurantProducts, saveRestaurantProduct } from "@/services/restaurant-pos/restaurant-service";

import { api } from "@/utils/api.service";

export default function ManageMenuItemPage({ mode = "create", id = null }: { mode?: string, id?: string | null }) {
  const router = useRouter();
  
  const [formData, setFormData] = useState<any>({ value: "", label: "", price: 0, category: "" });
  const [originalProduct, setOriginalProduct] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    api.get("/api/categories").then(res => {
      if (res.success && res.data) {
        setCategories(res.data);
      }
    });
  }, []);

  useEffect(() => {
    if (mode === "edit" && id) {
      api.get(`/api/products/${id}`).then(res => {
        if (res.success && res.data) {
           setOriginalProduct(res.data);
           setFormData({
             id: res.data.id,
             sku: res.data.sku,
             code: res.data.code,
             label: res.data.name,
             price: res.data.price,
             category: res.data.category?.id || "",
           });
        }
      });
    }
  }, [mode, id]);

  const handleChange = (key: string, val: string | number) => {
    setFormData((prev: any) => ({ ...prev, [key]: val }));
  };

  const handleSave = async () => {
    try {
      let payload: any = {
        name: formData.label,
        sku: formData.sku || `MENU-${Date.now()}`,
        code: formData.code || `MENU-${Date.now()}`,
        price: Number(formData.price),
        category: formData.category ? { id: Number(formData.category) } : null,
        productType: "GOODS",
        inventoryItem: false,
        saleable: true,
        active: true
      };
      if (mode === "edit" && id) {
        payload = { ...originalProduct, ...payload };
        if (payload.prices && payload.prices.length > 0) {
           payload.prices[0].price = Number(formData.price);
        } else {
           payload.prices = [{ price: Number(formData.price), currency: "BDT", priceType: "RETAIL" }];
        }
        await api.put(`/api/products/${id}`, payload);
      } else {
        payload.prices = [{ price: Number(formData.price), currency: "BDT", priceType: "RETAIL" }];
        await api.post(`/api/products`, payload);
      }
      router.push("/restaurant-pos/items");
    } catch (e) { console.error(e); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm border border-slate-100">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="rounded-full p-2 hover:bg-slate-100 text-slate-500 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === "create" ? "Add New Menu Item" : "Edit Menu Item"}
            </h1>
          </div>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-slate-800 shadow-md shadow-slate-900/10"
          >
            <Save size={16} /> Save Item
          </button>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Item Name</label>
            <input
              type="text"
              value={formData.label || ""}
              onChange={(e) => handleChange("label", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-slate-400"
              placeholder="e.g. Classic Cheeseburger"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Category</label>
            <select
              value={formData.category || ""}
              onChange={(e) => handleChange("category", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-slate-400"
            >
              <option value="">Select a category</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Price (৳)</label>
            <input
              type="number"
              value={formData.price ?? 0}
              onChange={(e) => handleChange("price", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-slate-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
