from fastapi import APIRouter, Depends, HTTPException, Query, status
from typing import Literal

from app.core.auth import get_current_user
from app.services.supabase import SupabaseRestError, rest_get

router = APIRouter(prefix="/api/v1")


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/marketplace/venues")
async def list_venues(
    q: str | None = None,
    locality: str | None = None,
    venue_type: str | None = None,
    event_type: str | None = None,
    featured_only: bool = False,
):
    params: dict[str, str] = {
        "select": "id,name,slug,description,venue_type,event_types,min_capacity,max_capacity,currency_code,indicative_price_min,indicative_price_max,cover_image_key,is_featured,branch_id,business_id,branches(id,name,locality,city,address_line_1),businesses(id,display_name,verification_status),venue_amenities(amenity_id,amenities(id,code,name))",
        "publication_status": "eq.published",
        "order": "is_featured.desc,created_at.desc",
        "limit": "50",
    }
    if venue_type and venue_type != "all":
        params["venue_type"] = f"eq.{venue_type}"
    if featured_only:
        params["is_featured"] = "eq.true"

    try:
        rows = await rest_get("venues", params)
    except SupabaseRestError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    locality_lower = locality.lower().strip() if locality and locality != "all" else ""
    event_type_value = event_type if event_type and event_type != "all" else ""
    query = q.lower().strip() if q else ""
    filtered = []
    for venue in rows:
        business = venue.get("businesses") or {}
        branch = venue.get("branches") or {}
        if business.get("verification_status") != "approved":
            continue
        if locality_lower and str(branch.get("locality", "")).lower() != locality_lower:
            continue
        if event_type_value and event_type_value not in (venue.get("event_types") or []):
            continue
        if query:
            haystack = " ".join(
                str(value or "")
                for value in (
                    venue.get("name"),
                    venue.get("description"),
                    venue.get("venue_type"),
                    branch.get("locality"),
                    branch.get("city"),
                    business.get("display_name"),
                )
            ).lower()
            if query not in haystack:
                continue
        filtered.append(venue)
    return filtered


@router.get("/marketplace/catalog")
async def catalog():
    try:
        amenities, plans = await rest_get("amenities", {"select": "*", "active": "eq.true", "order": "name"}), await rest_get(
            "subscription_plans", {"select": "*", "active": "eq.true", "order": "sort_order"}
        )
    except SupabaseRestError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    return {"amenities": amenities, "plans": plans}


@router.get("/marketplace/venues/{slug}")
async def venue_by_slug(slug: str):
    params = {
        "select": "id,name,slug,description,venue_type,event_types,min_capacity,max_capacity,currency_code,indicative_price_min,indicative_price_max,cover_image_key,is_featured,publication_status,branch_id,business_id,branches(id,name,locality,address_line_1,city,state,postal_code,phone),businesses(id,display_name,legal_name,verification_status),venue_amenities(amenities(id,code,name,category)),venue_packages(id,name,description,price_amount,currency_code,guest_limit,active),availability_blocks(id,start_date,end_date,block_type,note)",
        "slug": f"eq.{slug}",
        "publication_status": "eq.published",
        "limit": "1",
    }
    try:
        rows = await rest_get("venues", params)
    except SupabaseRestError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Venue not found")
    return rows[0]


@router.get("/account")
async def account(user: dict = Depends(get_current_user)):
    user_id = user["id"]
    token = user["_access_token"]
    try:
        profile = await rest_get("profiles", {"select": "*", "id": f"eq.{user_id}", "limit": "1"}, token)
        roles = await rest_get("user_roles", {"select": "role", "user_id": f"eq.{user_id}"}, token)
        memberships = await rest_get(
            "business_members",
            {
                "select": "business_id,member_role,status,businesses(id,display_name,verification_status,status)",
                "user_id": f"eq.{user_id}",
                "status": "eq.active",
            },
            token,
        )
    except SupabaseRestError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    return {
        "userId": user_id,
        "profile": profile[0] if profile else None,
        "roles": [row["role"] for row in roles],
        "memberships": memberships,
    }
