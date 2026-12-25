import asyncio
import json

from pywebpush import webpush, WebPushException
from sqlalchemy.ext.asyncio import AsyncSession
from app.crud.push_subscription_crud import push_subscription_crud_instance
from app.core.config import settings


class PushNotificationService:

    @staticmethod
    async def send_to_user(
            db: AsyncSession,
            user_id: int,
            title: str,
            body: str,
            url: str = "/",
    ):

        subscriptions = (
            await push_subscription_crud_instance.get_by_user(
                db,
                user_id,
            )
        )

        payload = json.dumps({
            "title": title,
            "body": body,
            "url": url,
        })

        for subscription in subscriptions:

            try:
                await asyncio.to_thread(
                    webpush,
                    subscription_info=subscription.subscription,
                    data=payload,
                    vapid_private_key=settings.VAPID_PRIVATE_KEY.replace(
                        "\\n", "\n"
                    ),
                    vapid_claims={
                        "sub": settings.VAPID_CLAIMS_EMAIL
                    },
                )

            except WebPushException as exc:

                status_code = (
                    exc.response.status_code
                    if exc.response is not None
                    else None
                )

                if status_code in (404, 410):
                    await push_subscription_crud_instance.delete(
                        db,
                        subscription,
                    )

                else:
                    # Log the error.
                    print(
                        f"Push notification failed: {exc}"
                    )

        await db.commit()
