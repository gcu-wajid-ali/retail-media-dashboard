import json
from collections.abc import Callable
from typing import Any

import redis

from .config import settings

_client: redis.Redis | None = None


def get_redis() -> redis.Redis:
    global _client
    if _client is None:
        _client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
    return _client


def cached(key: str, loader: Callable[[], Any], ttl: int | None = None) -> tuple[Any, bool]:
    """Return (value, hit). Falls back to the loader if Redis is unavailable."""
    ttl = ttl if ttl is not None else settings.analytics_cache_ttl_seconds
    try:
        r = get_redis()
        raw = r.get(key)
        if raw is not None:
            return json.loads(raw), True
        value = loader()
        r.set(key, json.dumps(value), ex=ttl)
        return value, False
    except redis.RedisError:
        return loader(), False
