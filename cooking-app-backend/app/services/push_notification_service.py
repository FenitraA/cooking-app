import asyncio
import json

import logging
from pywebpush import webpush, WebPushException
from sqlalchemy.ext.asyncio import AsyncSession
from app.crud.push_subscription_crud import push_subscription_crud_instance
from app.core.config import settings
from py_vapid import Vapid02

logger = logging.getLogger(__name__)


class PushNotificationService:

    @staticmethod
    async def send_to_household(
            db: AsyncSession,
            household_id: str | None = None,
            title: str = "Notification title",
            body: str = "This is a notification",
            url: str = "/",
    ):

        private_key = settings.VAPID_PRIVATE_KEY.replace("\\n", "\n").strip()

        vapid = Vapid02.from_pem(private_key.encode("utf-8"))
        subscriptions = (
            await push_subscription_crud_instance.get_by_household(
                db,
                household_id,
            )
        )

        payload = json.dumps({
            "title": title,
            "body": body,
            "url": url,
        })

        for subscription in subscriptions:

            try:
                logger.info("Found subscription for %s", household_id)

                await asyncio.to_thread(
                    webpush,
                    subscription_info=subscription.subscription,
                    data=payload,
                    vapid_private_key=vapid,
                    vapid_claims={
                        "sub": settings.VAPID_CLAIMS_EMAIL
                    },
                    ttl=3600,  # Keep the notification available for up to one hour
                )


            except WebPushException as exc:
                logger.exception("Push notification failed")

                status_code = (
                    exc.response.status_code
                    if exc.response is not None
                    else None
                )

                if exc.response is not None:

                    logger.error("HTTP status: %s", status_code)

                    logger.error("Response body: %s", exc.response.text)

                    logger.error("Response headers: %s", exc.response.headers)

                else:

                    logger.error("No HTTP response received: %s", exc)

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
