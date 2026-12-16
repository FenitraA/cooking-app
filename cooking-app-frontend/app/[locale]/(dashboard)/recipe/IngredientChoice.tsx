"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { SquareX, Plus } from "lucide-react";

import { IngredientBase } from "@/lib/ingredient/types";
import { RecipeIngredientBase } from "@/lib/recipe/types";
import GeneralAutocomplete from "@/components/forms/GeneralAutocomplete";
import { formatNumber, getIngredientName } from "@/lib/utils";
import { fetchIngredientByName } from "@/lib/ingredient/api";
import Field from "@/components/forms/Field";

type Props = {
  values: RecipeIngredientBase[];
  onChange: (items: RecipeIngredientBase[]) => void;

  className?: string;
};

export default function IngredientChoice({
  values,
  onChange,

  className,
}: Props) {
  const translations = useTranslations("Ingredient");

  const [error, setError] = useState<string | null>(null);
  const [selectedIngredient, setSelectedIngredient] =
    useState<IngredientBase | null>(null);
  const [quantity, setQuantityPerServing] = useState("0");

  function addItem() {
    if (!selectedIngredient) return;

    if (!quantity || Number(quantity) <= 0)
      return setError(translations("errors.requiredQuantity"));
    const exists = values.some(
      (item) => item.refIngredientId === selectedIngredient.id,
    );

    if (exists) {
      setSelectedIngredient(null);
      return;
    }

    const listItem = {
      id: "",
      insertionId: "",
      refIngredientId: selectedIngredient.id,
      ingredientName: selectedIngredient.name,
      ingredientUnit: selectedIngredient.unit,
      refRecipeId: "",
      quantity: String(quantity),
    };

    onChange([...values, listItem]);

    setSelectedIngredient(null);
    setQuantityPerServing("0");
  }

  function removeItem(itemToRemove: RecipeIngredientBase) {
    onChange(
      values.filter(
        (item) => item.refIngredientId !== itemToRemove.refIngredientId,
      ),
    );
  }

  return (
    <div className={["relative", className ?? ""].join(" ")}>
      {error && (
        <div className="rounded-lg bg-white/10 px-3 py-2 text-sm text-red-500">
          {error}
        </div>
      )}
      <div className="flex flex-col lg:flex-row lg:items-end justify-center gap-6 mt-1 py-3">
        <GeneralAutocomplete<IngredientBase>
          translationsKey="Ingredient"
          showShadow={false}
          className="col-span-1"
          value={selectedIngredient}
          onSelect={(d) => {
            setSelectedIngredient(d);
          }}
          onClear={() => {
            setSelectedIngredient(null);
          }}
          getName={getIngredientName}
          fetchOptions={fetchIngredientByName}
        />

        <div className="flex flex-row items-end justify-start gap-2">
          <Field
            id="quantity"
            type="decimal"
            value={String(quantity ?? "")}
            onChange={(v) => setQuantityPerServing(v)}
            placeholder={translations("fields.quantityPerServing")}
          />

          <div className="bg-white/10 border border-white/20 rounded-lg h-10 w-10 flex items-center justify-center text-gray-300 text-sm">
            {selectedIngredient?.unit}
          </div>
          <button
            type="button"
            onClick={addItem}
            disabled={!selectedIngredient}
            className="h-10 px-3 rounded-lg bg-custom-validation-green text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed hover:bg-custom-validation-green/90"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {values.length > 0 && (
        <div className="mt-3 space-y-2.5 pt-4 border-t border-white/15 pb-4 flex flex-col max-h-[40vh] overflow-y-auto pr-1">
          {values.map((item) => (
            <div
              key={item.refIngredientId}
              className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 w-full transition-all duration-200 hover:border-custom-sand-dune/30 hover:bg-white/8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-100 truncate">
                  {item.ingredientName}
                </div>
                <div className="text-xs font-medium text-custom-sand-dune shrink-0">
                  {formatNumber(item.quantity)} {item.ingredientUnit}
                </div>
              </div>

              <button
                type="button"
                onClick={() => removeItem(item)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-custom-button-red hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
              >
                <SquareX size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
