from pydantic import BaseModel
from typing import Optional, Any

class QuerySpec(BaseModel):
    query_id: str
    params: dict[str, Any]

class QueryResult(BaseModel):
    query_id: str
    params: dict[str, Any]
    rows: list[dict[str, Any]]

class IntentOutput(BaseModel):
    question: str
    queries: list[QuerySpec]
    query_result: list[QueryResult] | None = None

class ExplainOutput(BaseModel):
    analysis: list[str]
    recommendations: list[str]
    suggested_questions: list[str]