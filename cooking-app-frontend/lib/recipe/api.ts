import { apiFetch } from "../api-client";
import { ItemToBuyBase } from "../shopping/types";
import { appendSearchParams } from "../utils";
import { BASE_URL } from "../variables";
import type {
  DeleteMealData,
  MealBase,
  MealCreate,
  MealCreateResponse,
  MealIngredientRead,
  MealSearchParams,
  MealSearchResult,
  RecipeBase,
  RecipeCreate,
  RecipeCreateResponse,
  RecipeImageData,
  RecipeRead,
  RecipeSearchParams,
  RecipeSearchResult,
  RecipeToItemsToBuyData,
  RecipeUpdateData,
} from "./types";

export function createRecipe(
  body: RecipeCreate,
): Promise<RecipeCreateResponse> {
  return apiFetch<RecipeCreateResponse>(`${BASE_URL}/proxy/recipes`, {
    method: "POST",
    json: body,
  });
}

export function fetchRecipesSearch(
  searchParams: RecipeSearchParams,
): Promise<RecipeSearchResult> {
  const params = new URLSearchParams();

  appendSearchParams(params, searchParams);

  return apiFetch<RecipeSearchResult>(
    `${BASE_URL}/proxy/recipes?${params.toString()}`,
  );
}

export function fetchRecipeByName(name: string): Promise<RecipeBase[]> {
  const params = new URLSearchParams({ name });

  return apiFetch<RecipeBase[]>(
    `${BASE_URL}/proxy/recipes/select?${params.toString()}`,
  );
}

export function fetchRecipeById(recipeId: string): Promise<RecipeRead> {
  const params = new URLSearchParams({ recipe_id: recipeId });

  return apiFetch<RecipeRead>(
    `${BASE_URL}/proxy/recipes/one?${params.toString()}`,
  );
}

export function recipeToItemsToBuy(
  recipeId: string,
  nbServing: number,
): Promise<ItemToBuyBase[]> {
  const body: RecipeToItemsToBuyData = {
    recipeId: recipeId,
    nbServing: nbServing,
  };

  return apiFetch<ItemToBuyBase[]>(
    `${BASE_URL}/proxy/recipes/to-items-to-buy`,
    {
      method: "POST",
      json: body,
    },
  );
}

export function updateRecipe(body: RecipeUpdateData): Promise<RecipeRead> {
  return apiFetch<RecipeRead>(`${BASE_URL}/proxy/recipes/update`, {
    method: "PATCH",
    json: body,
  });
}

export function setRecipeImage(body: RecipeImageData): Promise<RecipeRead> {
  return apiFetch<RecipeRead>(`${BASE_URL}/proxy/recipes/image`, {
    method: "PATCH",
    json: body,
  });
}

export function createMeal(body: MealCreate): Promise<MealCreateResponse> {
  return apiFetch<MealCreateResponse>(`${BASE_URL}/proxy/recipes/meals`, {
    method: "POST",
    json: body,
  });
}

export function deleteMeal(body: DeleteMealData): Promise<MealBase> {
  return apiFetch<MealBase>(`${BASE_URL}/proxy/recipes/meals/delete`, {
    method: "PATCH",
    json: body,
  });
}

export function getMealSetupFromRecipe(
  recipeId: string,
  nbServing: number,
): Promise<MealIngredientRead[]> {
  const params = new URLSearchParams({
    recipe_id: recipeId,
    nb_serving: String(nbServing),
  });

  return apiFetch<MealIngredientRead[]>(
    `${BASE_URL}/proxy/recipes/meals/initial-setup?${params.toString()}`,
  );
}

export function fetchMealSearch(
  searchParams: MealSearchParams,
): Promise<MealSearchResult> {
  const params = new URLSearchParams();

  appendSearchParams(params, searchParams);

  return apiFetch<MealSearchResult>(
    `${BASE_URL}/proxy/recipes/meals?${params.toString()}`,
  );
}
