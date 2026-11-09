"""
Departments & Complaint Types API Router.
Authoritative source for departments and complaint types catalog.
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from bson import ObjectId

from database.db import get_database
from database.data_seed import DEPARTMENTS_CATALOG
from database.mongo_json import mongo_to_jsonable
from routes.auth import get_admin_uid_from_token

router = APIRouter()


class ComplaintTypeModel(BaseModel):
    name: str
    code: str
    priority: Optional[str] = "Medium"


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2)
    code: str = Field(min_length=2)
    category_alias: Optional[str] = None
    operational_dept: Optional[str] = "Public Works"
    duty: Optional[str] = "Other"
    complaint_types: List[ComplaintTypeModel] = []
    active: bool = True


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
async def list_departments():
    """Return all active departments with their complaint types."""
    try:
        db = await get_database()
        cursor = db.departments.find({"active": {"$ne": False}}).sort("name", 1)
        docs = await cursor.to_list(length=100)
        if docs:
            # Ensure every department includes "Other"
            for d in docs:
                types = d.get("complaint_types") or []
                if not any(t.get("code") == "OTHER" or t.get("name") == "Other" for t in types):
                    types.append({"name": "Other", "code": "OTHER", "priority": "Medium"})
                    d["complaint_types"] = types
            return [mongo_to_jsonable(d) for d in docs]
    except Exception:
        pass

    # Fallback to local catalog if database is not reachable
    return DEPARTMENTS_CATALOG


@router.get("/{code_or_id}", response_model=Dict[str, Any])
async def get_department(code_or_id: str):
    """Retrieve details for a single department by code or MongoDB ObjectId."""
    try:
        db = await get_database()
        query = {"code": code_or_id.upper()}
        if ObjectId.is_valid(code_or_id):
            query = {"$or": [{"_id": ObjectId(code_or_id)}, {"code": code_or_id.upper()}]}
        doc = await db.departments.find_one(query)
        if doc:
            return mongo_to_jsonable(doc)
    except Exception:
        pass

    for d in DEPARTMENTS_CATALOG:
        if d["code"] == code_or_id.upper() or d["name"].lower() == code_or_id.lower():
            return d

    raise HTTPException(status_code=404, detail="Department not found.")


@router.post("", response_model=Dict[str, Any])
@router.post("/", response_model=Dict[str, Any])
async def create_department(dept: DepartmentCreate, _admin: str = Depends(get_admin_uid_from_token)):
    """Admin-only endpoint to add or update a department in the catalog."""
    db = await get_database()
    types_list = [t.dict() for t in dept.complaint_types]
    if not any(t.get("code") == "OTHER" or t.get("name") == "Other" for t in types_list):
        types_list.append({"name": "Other", "code": "OTHER", "priority": "Medium"})

    dept_doc = {
        "name": dept.name.strip(),
        "code": dept.code.strip().upper(),
        "category_alias": dept.category_alias or dept.name,
        "operational_dept": dept.operational_dept or "Public Works",
        "duty": dept.duty or "Other",
        "complaint_types": types_list,
        "active": dept.active,
        "updated_at": datetime.utcnow()
    }

    res = await db.departments.update_one(
        {"code": dept_doc["code"]},
        {"$set": dept_doc, "$setOnInsert": {"created_at": datetime.utcnow()}},
        upsert=True
    )

    created = await db.departments.find_one({"code": dept_doc["code"]})
    return mongo_to_jsonable(created)

