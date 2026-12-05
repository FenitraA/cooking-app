from datetime import date

from fastapi import APIRouter, Depends, Request
from fastapi_cache import FastAPICache
from fastapi_cache.decorator import cache
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.cache_utils import household_aware_key_builder
from app.core.config import settings
from app.core.security import limiter, require_roles
from app.crud.stat_crud import stat_crud_instance
from app.db.database import get_db
from app.schemas.stat import IngredientExpenseStatistics

router = APIRouter(tags=["Stat"])


@router.get("/ingredient-expenses", response_model=IngredientExpenseStatistics)
@limiter.limit("30/minute")
@cache(
    expire=60 * 5,
    namespace="shopping_items:list",
    key_builder=household_aware_key_builder,
)
# @handle_endpoint_errors()
async def get_ingredient_expenses(
    request: Request,
    start_date: date | None = None,
    end_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user=Depends(require_roles(settings.READ_ONLY_ROLE_DENOMINATION)),
):
    household_id = current_user["ref_household_id"]
    return await stat_crud_instance.ingredient_expenses_in_time_interval(
        db,household_id, start_date, end_date
    )
