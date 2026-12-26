from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class Clause(BaseModel):
    title: str
    explanation: str = Field(description="Plain-language meaning and why it matters")


class KeyDate(BaseModel):
    date: str = Field(description="Date or deadline as written, or a relative period like '30 days after signing'")
    description: str


class RedFlag(BaseModel):
    issue: str
    severity: Literal["high", "medium", "low"]
    explanation: str


class RelevantLaw(BaseModel):
    law: str = Field(description="Statute and section, e.g. 'Contract Act 1872, s.73'")
    explanation: str


class DocumentAnalysis(BaseModel):
    document_type: str
    parties: list[str] = Field(default_factory=list)
    summary: str = Field(description="3-5 sentence plain-language summary")
    key_points: list[str] = Field(default_factory=list, description="Up to 6 most important points")
    key_clauses: list[Clause] = Field(default_factory=list)
    important_dates: list[KeyDate] = Field(default_factory=list)
    red_flags: list[RedFlag] = Field(default_factory=list)
    your_rights: list[str] = Field(default_factory=list)
    your_obligations: list[str] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    relevant_laws: list[RelevantLaw] = Field(default_factory=list)
    overall_risk: Literal["low", "medium", "high"] = "medium"
