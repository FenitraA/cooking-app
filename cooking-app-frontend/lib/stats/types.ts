import { CamelCasedPropertiesDeep } from "../case-types";

export interface IngredientExpenseStatisticElementApiResponse {
  ingredient_id: string;
  ingredient_name: string;
  total_quantity: string;
  total_price: string;
}

export type IngredientExpenseStatistic = CamelCasedPropertiesDeep<IngredientExpenseStatisticElementApiResponse>;

export interface IngredientExpenseStatisticsApiResponse {
  start_date: string | null;
  end_date: string | null;
  total_price: string;
  data: IngredientExpenseStatisticElementApiResponse[];
}

export type IngredientExpenseStatistics = CamelCasedPropertiesDeep<IngredientExpenseStatisticsApiResponse>;