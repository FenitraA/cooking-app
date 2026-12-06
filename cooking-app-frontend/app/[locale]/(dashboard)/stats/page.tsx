"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import IngredientExpenseChart from "./IngredientExpensesChart";

export default function StatsPage() {
  const t = useTranslations("Shopping");
  const [activeTab, setActiveTab] = useState<"IngredientExpense">(
    "IngredientExpense",
  );

  return (
    <div className="mx-auto">
      {/* Tabs */}
      <div className="mb-4 flex border-b border-white/20">
        <button
          onClick={() => setActiveTab("IngredientExpense")}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "IngredientExpense"
              ? "border-b-2 border-custom-sand-dune text-white"
              : "text-gray-400 hover:text-white"
          }`}
        >
          {t("tabs.shoppingHistory")}
        </button>
      </div>

      {/* Content */}
      <div>
        {activeTab === "IngredientExpense" && <IngredientExpenseChart />}
      </div>
    </div>
  );
}
