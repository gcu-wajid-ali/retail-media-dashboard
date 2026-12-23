"""Seed synthetic demo campaigns (not real client data)."""
import random

from app.db import Base, SessionLocal, engine
from app.models import Campaign

BRANDS = ["Northwind Outdoors", "Contoso Beauty", "Fabrikam Pets", "Tailspin Sports", "Adventure Foods"]
PLACEMENTS = ["search", "browse", "recommendations"]
STATUSES = ["draft", "active", "active", "paused"]


def main() -> None:
    Base.metadata.create_all(engine)
    random.seed(7)
    with SessionLocal() as db:
        if db.query(Campaign).count():
            print("campaigns already seeded")
            return
        for i in range(1, 31):
            brand = random.choice(BRANDS)
            db.add(Campaign(
                name=f"{brand} – Campaign {i}",
                brand=brand,
                placement=random.choice(PLACEMENTS),
                status=random.choice(STATUSES),
                daily_budget=round(random.uniform(50, 1500), 2),
            ))
        db.commit()
        print("seeded 30 campaigns")


if __name__ == "__main__":
    main()
