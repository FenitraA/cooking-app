from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.app_user import AppUser

import uuid
from datetime import datetime, UTC

if TYPE_CHECKING:
    from app.models.app_user import AppUser

from sqlalchemy import (
    String,
    DateTime,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

prefix = "push_subscription"

class PushSubscription(Base):
    __tablename__ = "push_subscriptions"

    id: Mapped[str] = mapped_column(
        String(64),
        primary_key=True,
        default=lambda: f"{prefix}_{uuid.uuid4()}",
    )

    endpoint: Mapped[str] = mapped_column(
        String,
        nullable=False,
        unique=True,
    )

    subscription: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )

    # Foreign keys
    ref_user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("app_user.id"), nullable=False
    )

    # Relationships
    user: Mapped["AppUser"] = relationship(back_populates="push_subscriptions")
