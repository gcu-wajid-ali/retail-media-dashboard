from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Placement = Literal["search", "browse", "recommendations"]
Status = Literal["draft", "active", "paused"]


class CampaignCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    brand: str = Field(min_length=1, max_length=80)
    placement: Placement
    daily_budget: float = Field(ge=0)
    status: Status = "draft"


class CampaignUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    brand: str | None = Field(default=None, min_length=1, max_length=80)
    placement: Placement | None = None
    daily_budget: float | None = Field(default=None, ge=0)
    status: Status | None = None


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    brand: str
    placement: Placement
    status: Status
    daily_budget: float
    created_at: datetime


class CampaignPage(BaseModel):
    items: list[CampaignOut]
    total: int


class CategoryStat(BaseModel):
    category: str
    reviews: int
    avg_rating: float
    verified_share: float


class DailyStat(BaseModel):
    day: str
    reviews: int
    avg_rating: float
