import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import analytics, cache
from app.db import Base, get_db
from app.main import app


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, expire_on_commit=False)

    def override():
        with Session() as s:
            yield s

    app.dependency_overrides[get_db] = override
    store: dict = {}

    def fake_cached(key, loader, ttl=None):
        if key in store:
            return store[key], True
        store[key] = loader()
        return store[key], False

    monkeypatch.setattr("app.main.cached", fake_cached)
    monkeypatch.setattr(analytics, "category_stats", lambda limit: [
        {"category": "Books", "reviews": 10, "avg_rating": 4.2, "verified_share": 0.8}][:limit])
    monkeypatch.setattr(analytics, "daily_stats", lambda c: (
        [{"day": "2015-01-21", "reviews": 5, "avg_rating": 4.0}] if c == "Books" else []))
    yield TestClient(app)
    app.dependency_overrides.clear()


def make(client, **kw):
    body = {"name": "Spring", "brand": "Acme", "placement": "search", "daily_budget": 100, **kw}
    return client.post("/campaigns", json=body)


def test_create_and_list_with_filters(client):
    assert make(client).status_code == 201
    make(client, brand="Other", status="active")
    page = client.get("/campaigns", params={"status": "active"}).json()
    assert page["total"] == 1 and page["items"][0]["brand"] == "Other"
    assert client.get("/campaigns", params={"brand": "acm"}).json()["total"] == 1


def test_validation_rejects_bad_input(client):
    assert make(client, daily_budget=-1).status_code == 422
    assert make(client, placement="banner").status_code == 422


def test_patch_and_delete(client):
    cid = make(client).json()["id"]
    r = client.patch(f"/campaigns/{cid}", json={"status": "active"})
    assert r.status_code == 200 and r.json()["status"] == "active"
    assert client.delete(f"/campaigns/{cid}").status_code == 204
    assert client.patch(f"/campaigns/{cid}", json={"status": "paused"}).status_code == 404


def test_analytics_are_cached(client):
    first = client.get("/analytics/categories")
    second = client.get("/analytics/categories")
    assert first.headers["X-Cache"] == "MISS" and second.headers["X-Cache"] == "HIT"
    assert client.get("/analytics/categories/Books/daily").status_code == 200
    assert client.get("/analytics/categories/Nope/daily").status_code == 404
