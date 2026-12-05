from datetime import date
from decimal import Decimal

from pydantic import BaseModel

#### SHOPPING STATS


# Expenses by ingredients during time interval per day
class IngredientExpenseStatisticElement(BaseModel):
    ingredient_id: str
    ingredient_name: str
    total_quantity: Decimal
    total_price: Decimal


class IngredientExpenseStatistics(BaseModel):
    start_date: date | None = None
    end_date: date | None = None
    total_price: Decimal
    data: list[IngredientExpenseStatisticElement]
