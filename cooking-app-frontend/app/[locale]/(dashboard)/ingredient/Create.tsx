"use client";
import Field from "@/components/forms/Field";
import { UnauthorizedError } from "@/lib/errors";
import { Button } from "flowbite-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  IngredientBase,
  IngredientImageData,
  IngredientTypeBase,
  IngredientUnitBase,
} from "@/lib/ingredient/types";
import {
  createIngredient,
  fetchIngredientTypes,
  fetchIngredientUnits,
  setIngredientImage,
} from "@/lib/ingredient/api";
import {
  getIngredientTypeName,
  getIngredientUnitName,
  uploadImagesToCloudinary,
} from "@/lib/utils";
import GeneralAutocomplete from "@/components/forms/GeneralAutocomplete";
import SafeImage from "@/components/forms/SafeImage";
import { getTranslatedError } from "@/lib/central-message";
import { useFormPersistence } from "@/app/hooks/useFormPersistence";
import { useImagePersistence } from "@/app/hooks/useImagePersistence";

export default function IngredientCreatePage({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const router = useRouter();
  const translations = useTranslations("Ingredient");
  const generalTranslations = useTranslations("General");

  const {
    value: ingredient,
    setValue: setIngredient,
    clearDraft: clearRecipe,
    isLoaded: itemLoaded,
  } = useFormPersistence<IngredientBase>("ingredient-create", {
    id: "",
    name: "",
    refIngredientUnitId: "",
    refIngredientTypeId: "",
    estimatedPrice: "0",
    imageUrl: null,
    storageKey: null,
  });

  const {
    image,
    saveImage,
    clearImage,
    isLoaded: imageLoaded,
  } = useImagePersistence("ingredient-create-image");

  const {
    value: selectedIngredientType,
    setValue: setSelectedIngredientType,
    clearDraft: clearSelectedIngredientType,
    isLoaded: selectedIngredientTypeLoaded,
  } = useFormPersistence<IngredientTypeBase | null>(
    "ingredient-selected-type",
    null,
  );

  const {
    value: selectedIngredientUnit,
    setValue: setSelectedIngredientUnit,
    clearDraft: clearSelectedIngredientUnit,
    isLoaded: selectedIngredientUnitLoaded,
  } = useFormPersistence<IngredientUnitBase | null>(
    "ingredient-selected-unit",
    null,
  );
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const isDraftLoaded =
    itemLoaded &&
    imageLoaded &&
    selectedIngredientTypeLoaded &&
    selectedIngredientUnitLoaded;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    const urls = image ? [URL.createObjectURL(image)] : [];
    setImagePreviews(urls);

    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [image]);

  async function onPickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (file) {
      await saveImage(file);
    }

    e.target.value = "";
  }

  async function removeImage() {
    await clearImage();
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setWarning(null);

    if (!ingredient.name.trim())
      return setError(translations("errors.requiredName"));
    if (!ingredient.refIngredientUnitId.trim())
      return setError(translations("errors.requiredUnit"));
    if (!ingredient.refIngredientTypeId.trim())
      return setError(translations("errors.requiredIngredientTypeId"));
    if (!ingredient.estimatedPrice || Number(ingredient.estimatedPrice) <= 0)
      return setError(translations("errors.requiredEstimatedPrice"));

    setSubmitting(true);

    try {
      // 1. Create the ingredient first
      const created = await createIngredient(ingredient);
      const ingredientId = created.id;

      // 2. Upload the image separately
      let imageUploadFailed = false;

      if (image) {
        try {
          const uploaded = await uploadImagesToCloudinary(
            [image],
            `ingredients/${ingredientId}`,
          );

          if (uploaded.length === 0) {
            throw new Error("Image upload failed");
          }

          const uploadedImage = uploaded[0];

          const imageBody: IngredientImageData = {
            id: ingredientId,
            imageUrl: uploadedImage.secureUrl,
            storageKey: uploadedImage.publicId,
          };

          await setIngredientImage(imageBody);
        } catch (imageError) {
          if (imageError instanceof UnauthorizedError) {
            throw imageError;
          }

          imageUploadFailed = true;
        }
      }

      // 3. Clear the form after successful ingredient creation
      clearRecipe();
      clearSelectedIngredientType();
      clearSelectedIngredientUnit();
      await clearImage();

      if (imageUploadFailed) {
        setSuccess(translations("success.created"));
        setWarning(translations("success.createdImageUploadFailed"));
      } else {
        setSuccess(translations("success.created"));
      }

      onCreated?.();
    } catch (e: unknown) {
      if (e instanceof UnauthorizedError) {
        router.replace("/login");
        return;
      }

      setError(getTranslatedError(e, translations));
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
          <Field
            id="name"
            className="w-full"
            label={translations("fields.name")}
            value={ingredient.name}
            onChange={(v) => setIngredient((p) => ({ ...p, name: v }))}
            placeholder={translations("fields.name")}
          />
          <GeneralAutocomplete<IngredientUnitBase>
            label={translations("fields.unit")}
            translationsKey="Ingredient"
            showShadow={false}
            className="w-full"
            value={selectedIngredientUnit}
            onSelect={(d) => {
              setSelectedIngredientUnit(d);
              setIngredient((p) => ({ ...p, refIngredientUnitId: d.id }));
            }}
            onClear={() => {
              setSelectedIngredientUnit(null);
              setIngredient((p) => ({ ...p, refIngredientUnitId: "" }));
            }}
            getName={getIngredientUnitName}
            fetchOptions={fetchIngredientUnits}
          />
          <Field
            id="estimatedPrice"
            className="w-full"
            type="decimal"
            label={translations("fields.estimatedPrice")}
            value={String(ingredient.estimatedPrice ?? "")}
            onChange={(v) =>
              setIngredient((p) => ({ ...p, estimatedPrice: v }))
            }
            placeholder={translations("fields.estimatedPrice")}
          />
          <GeneralAutocomplete<IngredientTypeBase>
            label={translations("fields.ingredientType")}
            translationsKey="Ingredient"
            showShadow={false}
            className="w-full"
            value={selectedIngredientType}
            onSelect={(d) => {
              setSelectedIngredientType(d);
              setIngredient((p) => ({ ...p, refIngredientTypeId: d.id }));
            }}
            onClear={() => {
              setSelectedIngredientType(null);
              setIngredient((p) => ({ ...p, refIngredientTypeId: "" }));
            }}
            getName={getIngredientTypeName}
            fetchOptions={fetchIngredientTypes}
          />
        </div>

        <div className="border rounded-xl bg-white/10 p-4 border-white/20 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-sm shadow-sm cursor-pointer text-gray-300">
              <span>{translations("images.choose")}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={onPickImages}
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            {imagePreviews.map((src, i) => (
              <div
                key={src}
                className="relative rounded-xl border border-white/20 bg-white/10 shadow-sm w-full sm:w-1/2 lg:w-1/3"
              >
                <div className="relative h-18 w-full">
                  <SafeImage
                    src={src}
                    alt={`preview-${i}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover rounded-t-xl"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => removeImage()}
                  className="flex flex-row justify-center items-center absolute -right-3 -top-3 rounded-4xl w-7 h-7 bg-red-500 text-xs border shadow-sm hover:bg-red-800 cursor-pointer"
                  aria-label={generalTranslations("actions.select")}
                >
                  <X size={16} className="text-white" />
                </button>

                <div className="p-2 text-xs text-gray-300 rounded-b-xl bg-white/10">
                  {image?.name}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-lg bg-custom-validation-green px-5 text-sm text-white disabled:bg-white/10 disabled:cursor-not-allowed cursor-pointer hover:bg-custom-validation-green/90"
          >
            {submitting
              ? generalTranslations("actions.saving")
              : translations("actions.save")}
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

          {warning && (
            <div className="rounded-lg border bg-yellow-500/10 px-3 py-2 text-sm text-yellow-400">
              {warning}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
