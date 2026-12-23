from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://rm:rm@localhost:5432/retail_media"
    redis_url: str = "redis://localhost:6379/0"
    clickhouse_host: str = "localhost"
    clickhouse_port: int = 8123
    clickhouse_user: str = "rm"
    clickhouse_password: str = "rm"
    clickhouse_database: str = "analytics"
    analytics_cache_ttl_seconds: int = 60
    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()
