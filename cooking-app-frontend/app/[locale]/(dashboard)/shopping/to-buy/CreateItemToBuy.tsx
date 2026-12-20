"use client";
import Field from "@/components/forms/Field";
import { getErrorMessage, UnauthorizedError } from "@/lib/errors";
import { Button } from "flowbite-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import GeneralAutocomplete from "@/components/forms/GeneralAutocomplete";
import { ItemCategoryBase, ItemToBuyBase } from "@/lib/shopping/types";
import { IngredientBase } from "@/lib/ingredient/types";
import {
  createItemToBuy,
  fetchIngredientItemCategory,
  fetchItemCategories,
} from "@/lib/shopping/api";
import {
  formatNumber,
  formatNumberToCurrency,
  getIngredientName,
  getItemCategoryName,
} from "@/lib/utils";
import { fetchIngredientByName } from "@/lib/ingredient/api";
import { useFormPersistence } from "@/app/hooks/useFormPersistence";

export default function ItemToBuyCreatePage({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const router = useRouter();
  const translations = useTranslations("ItemToBuy");
  const generalTranslations = useTranslations("General");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [ingredientCategory, setIngredientCategory] =
    useState<ItemCategoryBase | null>(null);

  const {
    value: itemToBuy,
    setValue: setItemToBuy,
    clearDraft: clearItemToBuyDraft,
    isLoaded: itemLoaded,
  } = useFormPersistence<ItemToBuyBase>("item-to-buy-create", {
    id: "",
    name: "",
    description: "",
    estimatedUnitPrice: "0",
    unitsToBuy: "0",
    refIngredientId: null,
    refShoppingItemId: null,
    refItemCategoryId: "",
    refHouseholdId: "",
  });

  const {
    value: selectedIngredient,
    setValue: setSelectedIngredient,
    clearDraft: clearIngredientDraft,
    isLoaded: ingredientLoaded,
  } = useFormPersistence<IngredientBase | null>(
    "item-to-buy-selected-ingredient",
    null,
  );

  const {
    value: selectedItemCategory,
    setValue: setSelectedItemCategory,
    clearDraft: clearCategoryDraft,
    isLoaded: categoryLoaded,
  } = useFormPersistence<ItemCategoryBase | null>(
    "item-to-buy-selected-category",
    null,
  );

  const isDraftLoaded = itemLoaded && ingredientLoaded && categoryLoaded;

  const currentUnit =
    selectedIngredient?.unit ?? generalTranslations("unitPiece");

  useEffect(() => {
    const loadIngredientCategory = async () => {
      try {
        const category = await fetchIngredientItemCategory();
        setIngredientCategory(category);
      } catch (err) {
        console.error(err);
      }
    };

    loadIngredientCategory();
  }, []);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const newErrors: Record<string, string> = {};

    if (!itemToBuy.name.trim())
      newErrors.name = translations("errors.requiredName");
    if (
      !itemToBuy.estimatedUnitPrice ||
      Number(itemToBuy.estimatedUnitPrice) <= 0
    )
      newErrors.estimatedUnitPrice = translations(
        "errors.requiredEstimatedUnitPrice",
      );
    if (!itemToBuy.unitsToBuy || Number(itemToBuy.unitsToBuy) <= 0)
      newErrors.unitsToBuy = translations("errors.requiredUnitsToBuy");
    if (!itemToBuy.refItemCategoryId.trim())
      newErrors.refItemCategoryId = translations("errors.requiredItemCategory");

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);

    try {
      await createItemToBuy(itemToBuy);

      clearItemToBuyDraft();
      clearIngredientDraft();
      clearCategoryDraft();

      setSuccess(translations("success.created"));
      onCreated?.();
    } catch (e: unknown) {
      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      const msg = getErrorMessage(e);
      setError(translations("errors.createFailed", { message: msg }));
    } finally {
      setSubmitting(false);
    }
  }

  if (!isDraftLoaded) {
    return (
      <div className="flex w-full min-h-full flex-col items-center justify-center rounded-xl border border-white/10 bg-white/10 py-12 px-6 shadow-hard-br">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-custom-sand-dune/20 border-t-custom-sand-dune" />
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl border w-full mx-auto min-h-full bg-white/10 py-4 px-6 shadow-hard-br space-y-6">
      <header className="relative mb-4 mx-1 flex items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-custom-sand-dune">
            {translations("createTitle")}
          </h1>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col flex-1 justify-between h-full space-y-6"
      >
        <div className="flex flex-row justify-left gap-6 items-end flex-wrap">
          <GeneralAutocomplete<IngredientBase>
            label={translations("fields.ingredient")}
            translationsKey="Ingredient"
            showShadow={false}
            className="w-full"
            value={selectedIngredient}
            onSelect={(d) => {
              setSelectedIngredient(d);

              setItemToBuy((p) => ({
                ...p,
                name: d.name,
                estimatedUnitPrice: d.estimatedPrice,
                refIngredientId: d.id,
                refItemCategoryId: ingredientCategory?.id ?? "",
              }));

              setSelectedItemCategory(ingredientCategory);
            }}
            onClear={() => {
              setSelectedIngredient(null);
              setItemToBuy((p) => ({ ...p, refIngredientUnitId: "" }));
            }}
            getName={getIngredientName}
            fetchOptions={fetchIngredientByName}
          />
          <Field
            id="name"
            className="w-full"
            label={translations("fields.name")}
            value={itemToBuy.name}
            onChange={(v) => setItemToBuy((p) => ({ ...p, name: v }))}
            error={errors.name}
            placeholder={translations("fields.name")}
          />
          <Field
            id="description"
            className="w-full"
            label={translations("fields.description")}
            value={itemToBuy.description}
            onChange={(v) => setItemToBuy((p) => ({ ...p, description: v }))}
            error={errors.description}
            placeholder={translations("fields.description")}
          />
          <div className="flex flex-row gap-4 w-full">
            <Field
              id="unitsToBuy"
              className="w-[80%]"
              type="decimal"
              label={translations("fields.unitsToBuy")}
              value={String(itemToBuy.unitsToBuy ?? "")}
              onChange={(v) => setItemToBuy((p) => ({ ...p, unitsToBuy: v }))}
              error={errors.unitsToBuy}
              placeholder={translations("fields.unitsToBuy")}
            />
            <Field
              id="currentUnit"
              className="flex-1"
              type="text"
              label={translations("fields.unit")}
              value={currentUnit}
              error={errors.unitsToBuy}
              isDisabled
            />
          </div>
          <div className="w-full space-y-1">
            <Field
              id="estimatedUnitPrice"
              className="w-full"
              type="decimal"
              label={translations("fields.estimatedUnitPrice")}
              value={String(itemToBuy.estimatedUnitPrice ?? "")}
              onChange={(v) =>
                setItemToBuy((p) => ({ ...p, estimatedUnitPrice: v }))
              }
              error={errors.estimatedUnitPrice}
              placeholder={translations("fields.estimatedUnitPrice")}
            />

            <p className="px-1 text-xs text-white/50">
              {generalTranslations("labels.total")}:{" "}
              <span className="font-semibold text-custom-sand-dune">
                {formatNumberToCurrency(
                  (Number(itemToBuy.estimatedUnitPrice) || 0) *
                    (Number(itemToBuy.unitsToBuy) || 0),
                )}
              </span>
            </p>
          </div>
          <GeneralAutocomplete<ItemCategoryBase>
            label={translations("fields.itemCategory")}
            translationsKey="ItemCategory"
            showShadow={false}
            className="w-full"
            value={selectedItemCategory}
            onSelect={(d) => {
              setSelectedItemCategory(d);
              setItemToBuy((p) => ({ ...p, refItemCategoryId: d.id }));
            }}
            onClear={() => {
              setSelectedItemCategory(null);
              setItemToBuy((p) => ({ ...p, refItemCategoryId: "" }));
            }}
            getName={getItemCategoryName}
            fetchOptions={fetchItemCategories}
            error={errors.refItemCategoryId}
          />
        </div>

        <div className="space-y-3">
          <Button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-lg bg-custom-validation-green px-5 text-sm text-white disabled:bg-white/10 disabled:cursor-not-allowed cursor-pointer hover:bg-custom-validation-green/90"
          >
            {submitting
              ? generalTranslations("actions.saving")
              : generalTranslations("actions.save")}
          </Button>

          {success && (
            <div className="rounded-lg bg-white/10 px-3 py-2 text-sm text-green-500">
              {success}
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-white/10 px-3 py-2 text-sm text-red-500">
              {error}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
