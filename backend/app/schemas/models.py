from pydantic import BaseModel
from typing import Optional

class UserSignup(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    description: str
    date: str  # ISO date

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    category: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None

class BudgetSet(BaseModel):
    monthly_limit: float
    month: int
    year: int


