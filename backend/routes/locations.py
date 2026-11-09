"""
Locations API Router for Smart Public Complaint Management System.
Authoritative source for all 36 States/UTs of India and their districts.
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List, Dict
from database.db import get_database
from database.data_seed import INDIA_LOCATIONS

router = APIRouter()


@router.get("/states", response_model=List[str])
async def get_states():
    """Return all 36 States and Union Territories of India in alphabetical order."""
    try:
        db = await get_database()
        cursor = db.locations.find({}, {"state": 1, "_id": 0})
        docs = await cursor.to_list(length=100)
        if docs:
            states = sorted([d["state"] for d in docs if d.get("state")])
            if states:
                return states
    except Exception:
        pass
    return sorted(list(INDIA_LOCATIONS.keys()))


@router.get("/districts", response_model=List[str])
async def get_districts(state: str = Query(..., description="Name of the State or Union Territory")):
    """Return all districts for the specified State or Union Territory."""
    norm_state = state.strip().lower()
    try:
        db = await get_database()
        doc = await db.locations.find_one({"country": "India", "state": {"$regex": f"^{state.strip()}$", "$options": "i"}})
        if doc and doc.get("districts"):
            return sorted(doc["districts"])
    except Exception:
        pass

    for k, districts in INDIA_LOCATIONS.items():
        if k.lower() == norm_state:
            return sorted(districts)

    raise HTTPException(status_code=404, detail=f"State '{state}' not found in India locations.")


@router.get("/all", response_model=Dict[str, List[str]])
async def get_all_locations():
    """Return complete mapping of State/UT -> list of districts."""
    try:
        db = await get_database()
        cursor = db.locations.find({}, {"state": 1, "districts": 1, "_id": 0})
        docs = await cursor.to_list(length=100)
        if docs:
            result = {d["state"]: sorted(d.get("districts", [])) for d in docs if d.get("state")}
            if result:
                return result
    except Exception:
        pass
    return {k: sorted(v) for k, v in INDIA_LOCATIONS.items()}

