from decimal import Decimal

from app.schemas.item_category import ItemCategoryRead
from app.schemas.item_to_buy import ItemToBuyData
from app.schemas.recipe import RecipeRead
from app.schemas.shopping_item import ShoppingItemRead


def get_total_estimated_price_from_items(
    shopping_items: list[ShoppingItemRead],
) -> Decimal:
    total = 0
    for item in shopping_items:
        total += item.shopping_item.unit_price * item.shopping_item.units_bought
    return total


def items_to_buy_from_recipe(
    household_id: str,
    recipe: RecipeRead,
    ingredient_item_category: ItemCategoryRead,
    nb_serving: int,
) -> list[ItemToBuyData]:
    responses = [
        ItemToBuyData(
            name=ingredient.ingredient_name,
            description=recipe.recipe.name,
            estimated_unit_price=ingredient.estimated_cost_per_unit,
            units_to_buy=ingredient.recipe_ingredient_base.quantity * nb_serving,
            ref_ingredient_id=ingredient.recipe_ingredient_base.ref_ingredient_id,
            ref_shopping_item_id=None,
            ref_item_category_id=ingredient_item_category.id,
            ref_household_id=household_id,
        )
        for ingredient in recipe.recipe_ingredients
    ]

    return responses
