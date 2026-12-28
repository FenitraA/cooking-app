from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import PushSubscription, Household, AppUser


class PushSubscriptionCRUD:
    async def get_by_endpoint(
            self,
            db: AsyncSession,
            endpoint: str,
    ):
        return await db.scalar(
            select(PushSubscription).where(
                PushSubscription.endpoint == endpoint
            )
        )

    async def get_by_user(
            self,
            db: AsyncSession,
            user_id: str,
    ):
        result = await db.scalars(
            select(PushSubscription).where(
                PushSubscription.ref_user_id == user_id
            )
        )

        return result.all()

    async def get_by_household(
            self,
            db: AsyncSession,
            household_id: str,
    ):
        result = await db.scalars(
            select(PushSubscription)
            .join(AppUser, AppUser.id == PushSubscription.ref_user_id)
            .where(
                AppUser.ref_household_id == household_id
            )
        )

        return result.all()

    async def create(
            self,
            db: AsyncSession,
            user_id: str,
            endpoint: str,
            subscription: dict,
    ):
        instance = PushSubscription(
            ref_user_id=user_id,
            endpoint=endpoint,
            subscription=subscription,
        )

        db.add(instance)
        await db.flush()
        await db.refresh(instance)

        return instance

    async def delete(
            self,
            db: AsyncSession,
            subscription: PushSubscription,
    ):
        await db.delete(subscription)
        await db.flush()


push_subscription_crud_instance = PushSubscriptionCRUD()
