from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

class ContractModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )

class EvidenceAnchor(ContractModel):
    document_id: str = Field(min_length=1)
    page_number: int = Field(gt=0)
    bbox: tuple[float, float, float, float]
    crop_path: str = Field(min_length=1)

class BudgetLineItem(ContractModel):
    id: str = Field(min_length=1)
    ministry: str = Field(min_length=1)
    sub_head: str = Field(min_length=1)
    description: str = Field(min_length=1)
    amount_ngn: float = Field(ge=0)
    verification_status: Literal["machine_extracted", "human_verified"] = "machine_extracted"
    anchor: EvidenceAnchor
