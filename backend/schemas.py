# Lab 12: Pydantic models. FastAPI uses them to validate request bodies and shape responses.
"""JSON request and response contracts used by the studio and field notebook."""
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from pipeline.gather import AshClass

class Register(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128, repr=False)
    @field_validator("password")
    @classmethod
    def strength(cls, value):
        if not (any(c.isalpha() for c in value) and any(c.isdigit() for c in value)):
            raise ValueError("Use a password with letters and a number")
        return value

class UserView(BaseModel):
    id: str
    email: str
    role: Literal["user","admin"]

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: str
    role: str

class Predict(BaseModel):
    model_config = ConfigDict(extra="forbid")
    specimen_id: str = Field(pattern=r"^EJ-[A-F0-9]{12}$")
    guess: AshClass | None = None

class Prediction(Predict):
    id: str
    prediction: AshClass
    expert_label: AshClass
    references: dict[str,str] = Field(default_factory=dict)
    probabilities: dict[str,float]
    model_version: str
    created_at: str

class NoteInput(BaseModel):
    title: str = Field(min_length=1,max_length=160)
    text: str = Field(max_length=5000)
    specimen_id: str = Field(pattern=r"^EJ-[A-F0-9]{12}$")
    @field_validator("title")
    @classmethod
    def valid_title(cls, title):
        if not title.strip():
            raise ValueError("Provide a title")
        return title.strip()

class RoleChange(BaseModel):
    role: Literal["user","admin"]

