"use client";
import Field from "@/components/forms/Field";
import { getErrorMessage, UnauthorizedError } from "@/lib/errors";
import { Button } from "flowbite-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getRecipeName } from "@/lib/utils";
import GeneralAutocomplete from "@/components/forms/GeneralAutocomplete";
import { PlanningRecipeCreate } from "@/lib/planning/types";
import { createPlanningRecipe } from "@/lib/planning/api";
import { fetchRecipeByName } from "@/lib/recipe/api";
import { RecipeBase } from "@/lib/recipe/types";
import MultipleDateField from "@/components/forms/MultipleDateField";
import { toPythonCompatibleDate } from "@/lib/planning/services";
import { logger } from "@/lib/logger";
import { useFormPersistence } from "@/app/hooks/useFormPersistence";

export default function CreatePlanning({
  onCreated,
}: {
  onCreated?: () => void;
}) {
  const router = useRouter();
  const translations = useTranslations("Planning");
  const generalTranslations = useTranslations("General");

  const {
    value: planningRecipe,
    setValue: setPlanningRecipe,
    clearDraft: clearPlanningRecipe,
    isLoaded: itemLoaded,
  } = useFormPersistence<PlanningRecipeCreate>("planning-create", {
    id: "",
    refRecipeId: "",
    refHouseholdId: "",
    // Placeholder date
    planningDate: "2000-01-01",
    description: "",
    nbServing: "0",
    planningDates: [],
  });
  const {
    value: planningDates,
    setValue: setPlanningDates,
    clearDraft: clearPlanningDates,
    isLoaded: planningDateLoaded,
  } = useFormPersistence<Date[]>("planning-dates", []);

  const {
    value: selectedRecipe,
    setValue: setSelectedRecipe,
    clearDraft: clearSelectedRecipe,
    isLoaded: selectedRecipeLoaded,
  } = useFormPersistence<RecipeBase | null>("planning-selected-recipe", null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDraftLoaded =
    itemLoaded && planningDateLoaded && selectedRecipeLoaded;

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!planningRecipe.refRecipeId.trim())
      return setError(translations("errors.requiredRecipe"));
    if (planningRecipe.planningDates.length == 0)
      return setError(translations("errors.requiredPlanningDate"));
    if (!planningRecipe.nbServing || Number(planningRecipe.nbServing) <= 0)
      return setError(translations("errors.requiredNbServing"));
    setSubmitting(true);

    try {
      logger.info("Planning recipe", planningRecipe);
      await createPlanningRecipe(planningRecipe);

      clearPlanningRecipe();
      clearSelectedRecipe();
      clearPlanningDates();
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
      <header className="relative mx-1 flex items-center justify-center rounded-xl border border-custom-sand-dune/30 bg-custom-sand-dune/5 px-6 py-3 shadow-sm">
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
          <GeneralAutocomplete<RecipeBase>
            label={translations("fields.chooseRecipe")}
            translationsKey="Recipe"
            showShadow={false}
            className="w-full lg:min-w-50"
            value={selectedRecipe}
            onSelect={(d) => {
              setSelectedRecipe(d);
              setPlanningRecipe((p) => ({
                ...p,
                refRecipeId: d.id,
              }));
            }}
            onClear={() => {
              setSelectedRecipe(null);
              setPlanningRecipe((p) => ({
                ...p,
                refRecipeId: "",
              }));
            }}
            getName={getRecipeName}
            fetchOptions={fetchRecipeByName}
          />
          <Field
            id="nbServing"
            label={translations("fields.nbServing")}
            type="decimal"
            className="w-full lg:min-w-50"
            value={String(planningRecipe.nbServing ?? "")}
            onChange={(v) =>
              setPlanningRecipe((p) => ({
                ...p,
                nbServing: v,
              }))
            }
          />
          <MultipleDateField
            label={translations("fields.planningDate")}
            className="w-full lg:min-w-50"
            value={planningDates}
            onChange={(v) => {
              setPlanningRecipe((p) => ({
                ...p,
                planningDates: toPythonCompatibleDate(v || []),
              }));
              setPlanningDates(v || []);
            }}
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
              : translations("actions.save")}
          </Button>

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
