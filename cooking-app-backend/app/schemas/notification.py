from pydantic import BaseModel, HttpUrl, Field


class PushSubscriptionData(BaseModel):
    endpoint: HttpUrl
    expirationTime: int | None = None
    keys: dict[str, str]


class PushUnsubscriptionData(BaseModel):
    endpoint: HttpUrl
