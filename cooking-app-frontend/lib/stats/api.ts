import { apiFetch } from "../api-client";
import { BASE_URL } from "../variables";
import { IngredientExpenseStatistics } from "./types";

export function fetchIngredientExpense(
  startDate: string,
  endDate: string,
): Promise<IngredientExpenseStatistics> {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });

  return apiFetch<IngredientExpenseStatistics>(
    `${BASE_URL}/proxy/stats/ingredient-expenses?${params.toString()}`,
  );
}