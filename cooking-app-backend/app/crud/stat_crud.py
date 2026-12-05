from datetime import date, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import func, select, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Shopping
from app.models.ingredient import Ingredient
from app.models.shopping_item import ShoppingItem
from app.schemas.stat import IngredientExpenseStatistics, IngredientExpenseStatisticElement


class StatCRUD:
    async def ingredient_expenses_in_time_interval(
            self,
            db: AsyncSession,
            household_id: str,
            start_date: date | None = None,
            end_date: date | None = None,
    ) -> IngredientExpenseStatistics:

        join_conditions = [
            ShoppingItem.ref_ingredient_id == Ingredient.id
        ]

        if start_date is not None:
            join_conditions.append(
                ShoppingItem.created_at >= datetime.combine(
                    start_date, time.min
                )
            )

        if end_date is not None:
            join_conditions.append(
                ShoppingItem.created_at < datetime.combine(
                    end_date + timedelta(days=1), time.min
                )
            )

        query = (
            select(
                Ingredient.id.label("ingredient_id"),
                Ingredient.name.label("ingredient_name"),
                func.coalesce(
                    func.sum(ShoppingItem.units_bought), 0
                ).label("total_quantity"),
                func.coalesce(
                    func.sum(
                        ShoppingItem.unit_price * ShoppingItem.units_bought
                    ),
                    Decimal("0"),
                ).label("total_price"),
            )
            .outerjoin(
                ShoppingItem,
                and_(*join_conditions),
            )
            .join(Shopping, Shopping.id == ShoppingItem.ref_shopping_id)
            .where(Shopping.ref_household_id == household_id)
            .group_by(Ingredient.id, Ingredient.name)
            .order_by(desc("total_price"))
        )

        # Sorting


        result = await db.execute(query)
        rows = result.mappings().all()

        data = [
            IngredientExpenseStatisticElement(**row)
            for row in rows
        ]

        return IngredientExpenseStatistics(
            start_date=start_date,
            end_date=end_date,
            total_price=sum(
                (item.total_price for item in data),
                Decimal("0"),
            ),
            data=data,
        )


stat_crud_instance = StatCRUD()
