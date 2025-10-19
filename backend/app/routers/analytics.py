from fastapi import APIRouter, Depends
from typing import Optional
from datetime import datetime

from ..db.mongo import expenses_collection
from ..core.security import verify_token

router = APIRouter(prefix="/api/analytics")

@router.get("/monthly-summary")
def get_monthly_summary(
    user_id: str = Depends(verify_token),
    month: Optional[int] = None,
    year: Optional[int] = None,
):
    now = datetime.now()
    month = month or now.month
    year = year or now.year

    start_date = f"{year}-{month:02d}-01"
    end_date = f"{year + 1}-01-01" if month == 12 else f"{year}-{month + 1:02d}-01"

    expenses = list(expenses_collection.find({
        "user_id": user_id,
        "date": {"$gte": start_date, "$lt": end_date},
    }))

    total_amount = sum(exp['amount'] for exp in expenses)
    expense_count = len(expenses)

    category_totals = {}
    for exp in expenses:
        cat = exp['category']
        category_totals[cat] = category_totals.get(cat, 0) + exp['amount']

    return {
        "month": month,
        "year": year,
        "total_amount": total_amount,
        "expense_count": expense_count,
        "category_breakdown": category_totals,
    }

@router.get("/category-breakdown")
def get_category_breakdown(
    user_id: str = Depends(verify_token),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
):
    query = {"user_id": user_id}
    if start_date or end_date:
        date_query = {}
        if start_date:
            date_query["$gte"] = start_date
        if end_date:
            date_query["$lte"] = end_date
        if date_query:
            query["date"] = date_query

    expenses = list(expenses_collection.find(query))

    category_totals = {}
    for exp in expenses:
        cat = exp['category']
        category_totals[cat] = category_totals.get(cat, 0) + exp['amount']

    return {"category_breakdown": category_totals}


