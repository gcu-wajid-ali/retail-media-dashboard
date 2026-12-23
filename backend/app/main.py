from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import analytics
from .cache import cached
from .config import settings
from .db import Base, engine, get_db
from .models import Campaign
from .schemas import (
    CampaignCreate,
    CampaignOut,
    CampaignPage,
    CampaignUpdate,
    CategoryStat,
    DailyStat,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Retail Media Dashboard API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Cache"],
)

DB = Annotated[Session, Depends(get_db)]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/campaigns", response_model=CampaignPage)
def list_campaigns(
    db: DB,
    status: str | None = None,
    brand: str | None = None,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    stmt = select(Campaign)
    if status:
        stmt = stmt.where(Campaign.status == status)
    if brand:
        stmt = stmt.where(Campaign.brand.ilike(f"%{brand}%"))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    items = db.scalars(stmt.order_by(Campaign.id.desc()).limit(limit).offset(offset)).all()
    return CampaignPage(items=items, total=total)


@app.post("/campaigns", response_model=CampaignOut, status_code=201)
def create_campaign(payload: CampaignCreate, db: DB):
    campaign = Campaign(**payload.model_dump())
    db.add(campaign)
    db.commit()
    return campaign


@app.patch("/campaigns/{campaign_id}", response_model=CampaignOut)
def update_campaign(campaign_id: int, payload: CampaignUpdate, db: DB):
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(404, "Campaign not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(campaign, field, value)
    db.commit()
    return campaign


@app.delete("/campaigns/{campaign_id}", status_code=204)
def delete_campaign(campaign_id: int, db: DB):
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(404, "Campaign not found")
    db.delete(campaign)
    db.commit()


@app.get("/analytics/categories", response_model=list[CategoryStat])
def categories(response: Response, limit: int = Query(10, ge=1, le=50)):
    data, hit = cached(f"analytics:categories:{limit}", lambda: analytics.category_stats(limit))
    response.headers["X-Cache"] = "HIT" if hit else "MISS"
    return data


@app.get("/analytics/categories/{category}/daily", response_model=list[DailyStat])
def daily(category: str, response: Response):
    data, hit = cached(f"analytics:daily:{category}", lambda: analytics.daily_stats(category))
    if not data:
        raise HTTPException(404, "Unknown category")
    response.headers["X-Cache"] = "HIT" if hit else "MISS"
    return data
