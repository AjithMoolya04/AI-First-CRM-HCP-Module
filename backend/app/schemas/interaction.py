from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime


class ProductSchema(BaseModel):
    name: str
    code: Optional[str] = None
    quantity: Optional[int] = None


class FollowUpRecommendation(BaseModel):
    action: str
    due_in_days: Optional[int] = None
    notes: Optional[str] = None


class InteractionCreate(BaseModel):
    doctor_name: Optional[str]
    hospital: Optional[str] = None
    notes: Optional[str]
    sentiment: Optional[str] = None
    products: Optional[List[ProductSchema]] = None
    follow_ups: Optional[List[FollowUpRecommendation]] = None


class InteractionOut(BaseModel):
    id: int
    doctor_name: Optional[str]
    hospital: Optional[str]
    notes: Optional[str]
    sentiment: Optional[str]
    products: Optional[List[ProductSchema]]
    follow_ups: Optional[List[FollowUpRecommendation]]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    model_config = {"from_attributes": True}
