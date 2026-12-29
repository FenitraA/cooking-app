from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.crud.push_subscription_crud import push_subscription_crud_instance
from app.db.database import get_db

from app.schemas.notification import (
    PushSubscriptionData,
    PushUnsubscriptionData,
)

router = APIRouter(
    tags=["Notifications"],
)


@router.post("/subscribe")
async def subscribe(
        data: PushSubscriptionData,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):
    endpoint = str(data.endpoint)

    existing = await push_subscription_crud_instance.get_by_endpoint(
        db,
        endpoint,
    )

    subscription_data = data.model_dump(mode="json")

    if existing:

        if existing.user_id != current_user["id"]:
            existing.user_id = current_user["id"]

        existing.subscription = subscription_data

    else:

        await push_subscription_crud_instance.create(
            db=db,
            user_id=current_user["id"],
            endpoint=endpoint,
            subscription=subscription_data,
        )

    await db.commit()

    return {
        "message": "Subscription registered successfully"
    }


@router.delete("/unsubscribe")
async def unsubscribe(
        data: PushUnsubscriptionData,
        db: AsyncSession = Depends(get_db),
        current_user=Depends(get_current_user),
):
    existing = await push_subscription_crud_instance.get_by_endpoint(
        db,
        str(data.endpoint),
    )

    if existing and existing.ref_user_id == current_user["id"]:
        await push_subscription_crud_instance.delete(
            db,
            existing,
        )

        await db.commit()

    return {
        "message": "Subscription removed successfully"
    }
