class AppException(Exception):
    def __init__(
            self,
            code: str,
            status_code: int = 400,
            details: dict | None = None,
    ):
        self.code = code
        self.status_code = status_code
        self.details = details or {}

        super().__init__(code)


class RefreshTokenNotFound(Exception):
    """Raised when the RefreshToken does not have a
    corresponding database equivalent."""


class RefreshTokenInvalid(Exception):
    """Raised when the RefreshToken is invalid or expired."""


class RefreshTokenRevoked(Exception):
    """Raised when the RefreshToken is revoked."""


class NotEnoughStock(AppException):
    def __init__(
            self,
            ingredient_name: str,
            ingredient_unit: str,
            missing_quantity: str,
    ):
        super().__init__(
            code="NOT_ENOUGH_STOCK",
            status_code=409,
            details={
                "ingredient_name": ingredient_name,
                "ingredient_unit": ingredient_unit,
                "missing_quantity": missing_quantity,
            },
        )


class IngredientStockHouseholdMismatchError(Exception):
    """Raised when one or more stocks do not belong to the expected household."""
