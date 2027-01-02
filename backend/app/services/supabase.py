from typing import Any
import httpx

from app.core.config import settings


class SupabaseRestError(RuntimeError):
    pass


def _configured_headers(token: str | None = None) -> dict[str, str]:
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise SupabaseRestError("Supabase is not configured")
    headers = {
        "apikey": settings.supabase_publishable_key,
        "Accept": "application/json",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


async def rest_get(
    path: str,
    params: dict[str, Any] | None = None,
    token: str | None = None,
) -> Any:
    url = f"{settings.supabase_url.rstrip('/')}/rest/v1/{path.lstrip('/')}"
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(url, params=params, headers=_configured_headers(token))
    if response.status_code >= 400:
        raise SupabaseRestError(response.text)
    return response.json()
