import clickhouse_connect

from .config import settings


def _client():
    return clickhouse_connect.get_client(
        host=settings.clickhouse_host,
        port=settings.clickhouse_port,
        username=settings.clickhouse_user,
        password=settings.clickhouse_password,
        database=settings.clickhouse_database,
    )


def category_stats(limit: int) -> list[dict]:
    result = _client().query(
        """
        SELECT product_category AS category,
               count() AS reviews,
               round(avg(star_rating), 2) AS avg_rating,
               round(avg(verified_purchase), 3) AS verified_share
        FROM reviews
        GROUP BY product_category
        ORDER BY reviews DESC
        LIMIT {limit:UInt32}
        """,
        parameters={"limit": limit},
    )
    return list(result.named_results())


def daily_stats(category: str) -> list[dict]:
    result = _client().query(
        """
        SELECT toString(review_date) AS day,
               count() AS reviews,
               round(avg(star_rating), 2) AS avg_rating
        FROM reviews
        WHERE product_category = {category:String}
        GROUP BY day
        ORDER BY day
        """,
        parameters={"category": category},
    )
    return list(result.named_results())
