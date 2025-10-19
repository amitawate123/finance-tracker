from fastapi import APIRouter, Depends
from typing import Optional
from datetime import datetime
import uuid

from ..db.mongo import budgets_collection, expenses_collection
from ..core.security import verify_token
from ..schemas.models import BudgetSet

router = APIRouter(prefix="/api/budget")

@router.get("/current")
def get_current_budget(
    user_id: str = Depends(verify_token),
    month: Optional[int] = None,
    year: Optional[int] = None,
):
    now = datetime.now()
    month = month or now.month
    year = year or now.year

    budget = budgets_collection.find_one({
        "user_id": user_id,
        "month": month,
        "year": year,
    }, {"_id": 0})

    if not budget:
        return {"budget": None, "message": "No budget set for this month"}

    start_date = f"{year}-{month:02d}-01"
    end_date = f"{year + 1}-01-01" if month == 12 else f"{year}-{month + 1:02d}-01"

    expenses = list(expenses_collection.find({
        "user_id": user_id,
        "date": {"$gte": start_date, "$lt": end_date},
    }))

    spent_amount = sum(exp['amount'] for exp in expenses)
    remaining = budget['monthly_limit'] - spent_amount
    percentage = (spent_amount / budget['monthly_limit'] * 100) if budget['monthly_limit'] > 0 else 0

    return {
        "budget": budget,
        "spent_amount": spent_amount,
        "remaining": remaining,
        "percentage": percentage,
        "status": "exceeded" if spent_amount > budget['monthly_limit'] else "on_track",
    }

@router.post("/set")
def set_budget(budget: BudgetSet, user_id: str = Depends(verify_token)):
    budget_id = str(uuid.uuid4())
    existing_budget = budgets_collection.find_one({
        "user_id": user_id,
        "month": budget.month,
        "year": budget.year,
    })

    if existing_budget:
        budgets_collection.update_one(
            {"user_id": user_id, "month": budget.month, "year": budget.year},
            {"$set": {"monthly_limit": budget.monthly_limit}},
        )
        return {"message": "Budget updated successfully"}
    else:
        budget_data = {
            "budget_id": budget_id,
            "user_id": user_id,
            "monthly_limit": budget.monthly_limit,
            "month": budget.month,
            "year": budget.year,
            "created_at": datetime.utcnow().isoformat(),
        }
        budgets_collection.insert_one(budget_data)
        clean_budget_data = {k: v for k, v in budget_data.items() if k != "_id"}
        return {"message": "Budget created successfully", "budget": clean_budget_data}


