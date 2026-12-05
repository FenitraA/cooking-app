from datetime import date

from fastapi import APIRouter, Depends, Query, Request
from fastapi_cache import FastAPICache
from fastapi_cache.decorator import cache
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.cache_utils import household_aware_key_builder
from app.core.config import settings
from app.core.security import limiter, require_roles
from app.crud.item_category_crud import item_category_crud_instance
from app.crud.item_to_buy_crud import item_to_buy_crud_instance
from app.crud.meal_crud import meal_crud_instance
from app.crud.recipe_crud import recipe_crud_instance
from app.db.database import get_db
from app.schemas.item_to_buy import ItemToBuyBase
from app.schemas.meal import (
    DeleteMealData,
    MealBase,
    MealCreate,
    MealCreateResponse,
    MealIngredientRead,
    MealSearchResult,
)
from app.schemas.recipe import (
    RecipeBase,
    RecipeCreate,
    RecipeCreateResponse,
    RecipeImageData,
    RecipeRead,
    RecipeSearchResult,
    RecipeToItemsToBuyData,
    RecipeUpdateData,
)
from app.services.shopping_service import items_to_buy_from_recipe

router = APIRouter(tags=["Recipes"])


@router.post("", response_model=RecipeCreateResponse)
@limiter.limit("5/minute")
# @handle_endpoint_errors()
async def create_recipe(
    request: Request,
    data: RecipeCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    data.ref_household_id = current_user["ref_household_id"]
    result = await recipe_crud_instance.create(db, data)
    await db.commit()
    await FastAPICache.clear(namespace="recipes:list")
    await FastAPICache.clear(namespace="recipes:select")
    return result


@router.patch("/image", response_model=RecipeRead)
@limiter.limit("30/minute")
# @handle_endpoint_errors()
async def set_recipe_image(
    request: Request,
    data: RecipeImageData,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    result = await recipe_crud_instance.set_image(db, household_id, data)
    await db.commit()
    await FastAPICache.clear(namespace="recipes:list")
    await FastAPICache.clear(namespace="recipes:detail")
    return result


@router.get("", response_model=RecipeSearchResult)
@limiter.limit("30/minute")
@cache(
    expire=60 * 15, namespace="recipes:list", key_builder=household_aware_key_builder
)
# @handle_endpoint_errors()
async def search_recipes(
    request: Request,
    name: str | None = None,
    max_making_time: int | None = None,
    ingredient_ids: list[str] = Query(default=[]),
    offset: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    return await recipe_crud_instance.search_with_pagination(
        db, household_id, name, max_making_time, ingredient_ids, offset, limit
    )


@router.get("/select", response_model=list[RecipeBase])
@limiter.limit("30/minute")
@cache(
    expire=60 * 15, namespace="recipes:select", key_builder=household_aware_key_builder
)
# @handle_endpoint_errors()
async def autocomplete_recipes(
    request: Request,
    name: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    return await recipe_crud_instance.select_search(db, household_id, name)


@router.get("/one", response_model=RecipeRead)
@limiter.limit("30/minute")
@cache(
    expire=60 * 15, namespace="recipes:detail", key_builder=household_aware_key_builder
)
# @handle_endpoint_errors()
async def get_recipe(
    request: Request,
    recipe_id: str,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    return await recipe_crud_instance.get_one(db, household_id, recipe_id)


@router.post("/to-items-to-buy", response_model=list[ItemToBuyBase])
@limiter.limit("30/minute")
@cache(
    expire=60 * 15, namespace="recipes:detail", key_builder=household_aware_key_builder
)
# @handle_endpoint_errors()
async def recipe_to_item_to_buy(
    request: Request,
    data: RecipeToItemsToBuyData,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    recipe = await recipe_crud_instance.get_one(db, household_id, data.recipe_id)
    ingredient_item_category = (
        await item_category_crud_instance.get_ingredient_category(db)
    )
    items_to_buy_data = items_to_buy_from_recipe(
        household_id, recipe, ingredient_item_category, data.nb_serving
    )
    results = await item_to_buy_crud_instance.create_batch(db, items_to_buy_data)

    await db.commit()
    await FastAPICache.clear(namespace="items_to_buy:list")

    return results


@router.patch("/update", response_model=RecipeRead)
@limiter.limit("5/minute")
# @handle_endpoint_errors()
async def update_recipe(
    request: Request,
    data: RecipeUpdateData,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    result = await recipe_crud_instance.update(db, household_id, data)
    await db.commit()
    await FastAPICache.clear(namespace="recipes:list")
    await FastAPICache.clear(namespace="recipes:select")
    await FastAPICache.clear(namespace="recipes:detail")
    await FastAPICache.clear(namespace="meals:setup")
    return result


@router.post("/meals", response_model=MealCreateResponse)
@limiter.limit("5/minute")
# @handle_endpoint_errors()
async def create_meal(
    request: Request,
    data: MealCreate,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    result = await meal_crud_instance.create(db, data)
    await db.commit()
    await FastAPICache.clear(namespace="meals:list")
    return result


@router.get("/meals", response_model=MealSearchResult)
@limiter.limit("30/minute")
@cache(expire=60 * 5, namespace="meals:list", key_builder=household_aware_key_builder)
# @handle_endpoint_errors()
async def search_meals(
    request: Request,
    recipe_name: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    offset: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    return await meal_crud_instance.search_with_pagination(
        db, recipe_name, start_date, end_date, offset, limit
    )


@router.get("/meals/initial-setup", response_model=list[MealIngredientRead])
@limiter.limit("30/minute")
@cache(expire=60 * 5, namespace="meals:setup", key_builder=household_aware_key_builder)
# @handle_endpoint_errors()
async def meal_initial_setup(
    request: Request,
    recipe_id: str,
    nb_serving: int,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    return await meal_crud_instance.get_meal_recipe_setup(
        db, household_id, recipe_id, nb_serving
    )


@router.patch("/meals/delete", response_model=MealBase)
@limiter.limit("5/minute")
# @handle_endpoint_errors()
async def delete_meal(
    request: Request,
    delete_data: DeleteMealData,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.BASIC_ROLE_DENOMINATION)),
):
    result = await meal_crud_instance.soft_delete(db, delete_data.meal_id)
    await db.commit()
    await FastAPICache.clear(namespace="meals:list")
    return result
