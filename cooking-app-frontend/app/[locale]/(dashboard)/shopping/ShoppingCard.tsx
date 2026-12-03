
"use client";

import CustomAccordion from "@/components/forms/CustomAccordion";
import { ShoppingRead } from "@/lib/shopping/types";
import {
  formatDateFRNoTime,
  formatNumber,
  formatNumberToCurrency,
} from "@/lib/utils";
import { useTranslations } from "next-intl";

export type RecipeCardProps = {
  data: ShoppingRead;
};

export default function RecipeCard({ data }: RecipeCardProps) {
  const translations = useTranslations("Shopping");
  const generalTranslations = useTranslations("General");

  return (
    <CustomAccordion
      title={
        <div className="flex w-full flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex flex-1 flex-col text-left">
            <div className="flex flex-row gap-3 justify-between sm:justify-start items-center">
              <span className="text-lg font-bold text-custom-sand-dune">
                {formatDateFRNoTime(data.shopping.shoppingDate)}
              </span>
            </div>

            <span className="text-sm text-white/70">
              {data.shoppingItems.length} {translations("items")}
            </span>

            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              <span className="text-custom-money-green font-semibold">
                💰 {formatNumberToCurrency(data.totalCost)}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex flex-col lg:flex-row gap-6 text-gray-300">
        {/* Items */}
        <div className="w-full">
          <header className="mb-2 px-2 py-2 border-b border-custom-sand-dune">
            <h2 className="text-md font-semibold text-custom-sand-dune tracking-tight">
              {translations("items")}
            </h2>
          </header>

          <div className="space-y-2">
            {data.shoppingItems.map((item) => (
              <div
                key={item.shoppingItem.id}
                className="
                  group relative rounded-xl border px-3 py-2.5
                  transition-all duration-200
                  border-white/10 bg-white/5
                  hover:border-l-4 hover:border-l-custom-sand-dune
                  hover:bg-white/8
                "
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">

                  {/* Item Name */}
                  <div className="flex items-center min-w-0 sm:flex-1">
                    <h3 className="font-semibold text-sm text-gray-100 truncate">
                      {item.shoppingItem.name}
                    </h3>
                  </div>

                  {/* Price, Quantity & Total */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-5 sm:w-auto sm:flex sm:items-center">

                    {/* Unit Price */}
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-custom-money-green truncate">
                        {formatNumberToCurrency(
                          item.shoppingItem.unitPrice
                        )}
                      </p>
                    </div>

                    {/* Quantity */}
                    <div className="min-w-0 sm:w-28">
                      <p className="font-semibold text-xs text-gray-200 truncate">
                        {formatNumber(item.shoppingItem.unitsBought)}{" "}
                        {item.ingredientUnit ?? generalTranslations("unitPiece")}
                      </p>
                    </div>

                    {/* Total */}
                    <div className="min-w-0 sm:w-32">
                      <p className="font-bold text-sm text-custom-money-green truncate">
                        {formatNumberToCurrency(
                          Number(item.shoppingItem.unitsBought) *
                            Number(item.shoppingItem.unitPrice)
                        )}
                      </p>
                    </div>

                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CustomAccordion>
  );
}
