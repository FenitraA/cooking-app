
import { memo } from "react";
import SafeImage from "@/components/forms/SafeImage";
import { formatNumber, formatNumberToCurrency } from "@/lib/utils";
import { useTranslations } from "next-intl";

export type IngredientCardProps = {
  ingredientId: string;
  name: string;
  imageUrl?: string | null;
  unit: string;
  estimatedPrice: number;
  quantityLeft: number;
  ingredientType?: string;
  onImageClick?: (imageUrl: string) => void;
};

function IngredientCard({
  ingredientId,
  name,
  imageUrl,
  unit,
  estimatedPrice,
  quantityLeft,
  ingredientType,
  onImageClick,
}: IngredientCardProps) {
  const t = useTranslations("General");

  return (
    <div
      className="
        flex items-center gap-3
        rounded-xl
        border border-custom-sand-dune/30
        bg-custom-dark-blue
        p-3
        text-white
        transition-all duration-200
        hover:border-custom-sand-dune/70
        hover:bg-white/4
        cursor-pointer
      "
    >
      {/* Thumbnail */}
      <div
        className="
          relative shrink-0
          h-14 w-14
          overflow-hidden rounded-lg
          border border-custom-sand-dune/40
        "
        onClick={(e) => {
          e.stopPropagation();
          onImageClick?.(
            imageUrl ?? "/images/ingredient_placeholder.jpg"
          );
        }}
      >
        <SafeImage
          src={imageUrl ?? "/images/ingredient_placeholder.jpg"}
          alt={`ingredient-image-${ingredientId}`}
          fill
          sizes="56px"
          className="object-cover"
        />
      </div>

      {/* Information */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white truncate">
            {name}
          </h3>

          {ingredientType && (
            <span className="
              shrink-0 max-w-24 truncate
              rounded-full border border-white/10
              bg-white/5 px-2 py-0.5
              text-[10px] text-gray-400
            ">
              {ingredientType}
            </span>
          )}
        </div>

        {/* Price and stock */}
        <div className="flex items-center gap-4 mt-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase text-gray-500">
              {t("price")}
            </p>
            <p className="text-xs font-semibold text-custom-money-green truncate">
              {formatNumberToCurrency(estimatedPrice)}
              <span className="text-gray-500 font-normal ml-1">
                / {unit}
              </span>
            </p>
          </div>

          <div className="h-7 w-px bg-white/10" />

          <div className="min-w-0">
            <p className="text-[10px] uppercase text-gray-500">
              {t("stock")}
            </p>
            <p className="text-xs font-semibold text-custom-sand-dune">
              {formatNumber(quantityLeft)}
              <span className="text-gray-400 font-normal ml-1">
                {unit}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(IngredientCard);
