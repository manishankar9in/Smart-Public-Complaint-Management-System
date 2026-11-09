"""
Website & Portal Technical Issues Router (Help & Report Issue).
Keeps technical website difficulties strictly separated from civic public complaints.
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from bson import ObjectId

from database.db import get_database
from database.mongo_json import mongo_to_jsonable
from routes.auth import get_admin_uid_from_token

router = APIRouter()


class WebsiteIssueCreate(BaseModel):
    user_id: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = "public"
    issue_type: str = Field(..., description="Technical difficulty category")
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=10)
    page_url: Optional[str] = None
    browser_info: Optional[str] = None


class WebsiteIssueUpdate(BaseModel):
    status: str = Field(..., description="NEW, UNDER_REVIEW, RESOLVED, REJECTED")
    admin_note: Optional[str] = None


@router.post("", response_model=Dict[str, Any])
@router.post("/", response_model=Dict[str, Any])
async def report_website_issue(issue: WebsiteIssueCreate):
    """Submit a technical website or application difficulty."""
    db = await get_database()
    doc = {
        "user_id": issue.user_id,
        "email": str(issue.email) if issue.email else None,
        "role": issue.role,
        "issue_type": issue.issue_type.strip(),
        "title": issue.title.strip(),
        "description": issue.description.strip(),
        "page_url": issue.page_url,
        "browser_info": issue.browser_info,
        "status": "NEW",
        "admin_note": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }

    res = await db.website_issues.insert_one(doc)
    doc["_id"] = str(res.inserted_id)
    return mongo_to_jsonable(doc)


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
async def list_website_issues(
    status: Optional[str] = Query(None),
    issue_type: Optional[str] = Query(None),
    _admin: str = Depends(get_admin_uid_from_token)
):
    """Admin-only endpoint to list all technical reports."""
    db = await get_database()
    query = {}
    if status and status.upper() != "ALL":
        query["status"] = status.upper()
    if issue_type and issue_type.upper() != "ALL":
        query["issue_type"] = issue_type

    cursor = db.website_issues.find(query).sort("created_at", -1)
    docs = await cursor.to_list(length=200)
    return [mongo_to_jsonable(d) for d in docs]


@router.put("/{issue_id}", response_model=Dict[str, Any])
async def update_website_issue(
    issue_id: str,
    update: WebsiteIssueUpdate,
    _admin: str = Depends(get_admin_uid_from_token)
):
    """Admin-only endpoint to resolve or update the status of a website difficulty report."""
    if not ObjectId.is_valid(issue_id):
        raise HTTPException(status_code=400, detail="Invalid issue ID.")

    db = await get_database()
    update_data = {
        "status": update.status.upper(),
        "updated_at": datetime.utcnow()
    }
    if update.admin_note is not None:
        update_data["admin_note"] = update.admin_note.strip()

    res = await db.website_issues.update_one(
        {"_id": ObjectId(issue_id)},
        {"$set": update_data}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Website issue not found.")

    doc = await db.website_issues.find_one({"_id": ObjectId(issue_id)})
    return mongo_to_jsonable(doc)

