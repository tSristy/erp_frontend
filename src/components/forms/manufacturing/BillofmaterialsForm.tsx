"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
} from "lucide-react";

import {
  BillOfMaterialDTO,
  BomItemDTO,
  fetchBomById,
  createBom,
  updateBom,
  fetchFinishedGoods,
  fetchRawMaterials,
} from "@/services/production/production-service";

export default function ManageBOMPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode =
    searchParams.get("mode") || "create";

  const id = searchParams.get("id");

  const readOnly = mode === "view";

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [fgOptions, setFgOptions] =
    useState<
      { value: string; label: string }[]
    >([]);

  const [rmOptions, setRmOptions] =
    useState<
      { value: string; label: string }[]
    >([]);

  const [formData, setFormData] =
    useState<BillOfMaterialDTO>({
      finishedGoodId: "",
      baseQuantity: 1,
      active: true,
      items: [],
    });

  useEffect(() => {
    loadData();
  }, [id, mode]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [fgs, rms] =
        await Promise.all([
          fetchFinishedGoods(),
          fetchRawMaterials(),
        ]);

      setFgOptions(fgs);
      setRmOptions(rms);

      if (
        mode !== "create" &&
        id
      ) {
        const bom =
          await fetchBomById(
            Number(id)
          );

        setFormData(bom);
      }
    } catch (error) {
      console.error(
        "Failed to load BOM",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (
        !formData.finishedGoodId
      ) {
        alert(
          "Finished Good is required"
        );
        return;
      }

      if (
        formData.items.length === 0
      ) {
        alert(
          "At least one component is required"
        );
        return;
      }

      setSaving(true);

      if (mode === "create") {
        await createBom(formData);
      } else if (id) {
        await updateBom(
          Number(id),
          formData
        );
      }

      router.push(
        "/manufacturing/billofmaterials"
      );
    } catch (error) {
      console.error(
        "Failed to save BOM",
        error
      );

      alert(
        "Failed to save BOM"
      );
    } finally {
      setSaving(false);
    }
  };

  const addItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          rawMaterialId: "",
          quantity: 1,
        },
      ],
    }));
  };

  const removeItem = (
    index: number
  ) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter(
        (_, i) => i !== index
      ),
    }));
  };

  const updateItem = (
    index: number,
    field: keyof BomItemDTO,
    value: any
  ) => {
    const items = [
      ...formData.items,
    ];

    items[index] = {
      ...items[index],
      [field]: value,
    };

    setFormData({
      ...formData,
      items,
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-10 font-sans">
      <div className="mx-auto max-w-5xl rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
        {/* Header */}

        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() =>
                router.back()
              }
              className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
            >
              <ArrowLeft size={20} />
            </button>

            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {mode === "create"
                ? "Create Bill Of Material"
                : mode === "view"
                ? "View Bill Of Material"
                : "Edit Bill Of Material"}
            </h1>
          </div>

          {!readOnly && (
            <button
              onClick={
                handleSave
              }
              disabled={
                saving
              }
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/10 transition-all hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save size={16} />
              {saving
                ? "Saving..."
                : "Save BOM"}
            </button>
          )}
        </div>

        {/* Header Fields */}

        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Finished Good
            </label>

            <select
              disabled={
                readOnly
              }
              value={
                formData.finishedGoodId
              }
              onChange={(e) =>
                setFormData({
                  ...formData,
                  finishedGoodId:
                    e.target.value,
                })
              }
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 disabled:bg-slate-100"
            >
              <option value="">
                Select Finished Good
              </option>

              {fgOptions.map(
                (fg) => (
                  <option
                    key={
                      fg.value
                    }
                    value={
                      fg.value
                    }
                  >
                    {
                      fg.label
                    }
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Base Quantity
            </label>

            <input
              type="number"
              disabled={
                readOnly
              }
              value={
                formData.baseQuantity
              }
              onChange={(e) =>
                setFormData({
                  ...formData,
                  baseQuantity:
                    Number(
                      e.target
                        .value
                    ),
                })
              }
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              disabled={
                readOnly
              }
              checked={
                formData.active
              }
              onChange={(e) =>
                setFormData({
                  ...formData,
                  active:
                    e.target
                      .checked,
                })
              }
              className="h-5 w-5"
            />

            <label className="text-sm font-semibold text-slate-700">
              Active
            </label>
          </div>
        </div>

        {/* Components */}

        <div className="border-t border-slate-100 pt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Raw Materials /
              Components
            </h2>

            {!readOnly && (
              <button
                onClick={
                  addItem
                }
                className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-800"
              >
                <Plus size={16} />
                Add Component
              </button>
            )}
          </div>

          <div className="space-y-4">
            {formData.items.map(
              (
                item,
                index
              ) => (
                <div
                  key={
                    index
                  }
                  className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex-1">
                    <select
                      disabled={
                        readOnly
                      }
                      value={
                        item.rawMaterialId
                      }
                      onChange={(
                        e
                      ) =>
                        updateItem(
                          index,
                          "rawMaterialId",
                          e
                            .target
                            .value
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none disabled:bg-slate-100"
                    >
                      <option value="">
                        Select Raw Material
                      </option>

                      {rmOptions.map(
                        (
                          rm
                        ) => (
                          <option
                            key={
                              rm.value
                            }
                            value={
                              rm.value
                            }
                          >
                            {
                              rm.label
                            }
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="w-36">
                    <input
                      type="number"
                      disabled={
                        readOnly
                      }
                      value={
                        item.quantity
                      }
                      onChange={(
                        e
                      ) =>
                        updateItem(
                          index,
                          "quantity",
                          Number(
                            e
                              .target
                              .value
                          )
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none disabled:bg-slate-100"
                    />
                  </div>

                  {!readOnly && (
                    <button
                      onClick={() =>
                        removeItem(
                          index
                        )
                      }
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2
                        size={
                          18
                        }
                      />
                    </button>
                  )}
                </div>
              )
            )}

            {formData.items
              .length ===
              0 && (
              <div className="py-8 text-center text-sm text-slate-500">
                No components added.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}