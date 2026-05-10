
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON
from sqlalchemy.sql import func

from ..database import Base


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    doctor_name = Column(String(255), index=True, nullable=True)
    hospital = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    sentiment = Column(String(64), nullable=True)
    products = Column(JSON, nullable=True)
    follow_ups = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
