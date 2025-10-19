from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
import uuid
from datetime import datetime

from ..db.mongo import expenses_collection
from ..schemas.models import ExpenseCreate, ExpenseUpdate
from ..core.security import verify_token

router = APIRouter(prefix="/api/expenses")

@router.get("")
def get_expenses(
    user_id: str = Depends(verify_token),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category: Optional[str] = None,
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
    if category:
        query["category"] = category

    expenses = list(expenses_collection.find(query, {"_id": 0}).sort("date", -1))
    return {"expenses": expenses}

@router.post("")
def create_expense(expense: ExpenseCreate, user_id: str = Depends(verify_token)):
    expense_id = str(uuid.uuid4())
    expense_data = {
        "expense_id": expense_id,
        "user_id": user_id,
        "amount": expense.amount,
        "category": expense.category,
        "description": expense.description,
        "date": expense.date,
        "created_at": datetime.utcnow().isoformat(),
    }
    expenses_collection.insert_one(expense_data)
    clean_expense_data = {k: v for k, v in expense_data.items() if k != "_id"}
    return {"message": "Expense created successfully", "expense": clean_expense_data}

@router.put("/{expense_id}")
def update_expense(expense_id: str, expense: ExpenseUpdate, user_id: str = Depends(verify_token)):
    existing_expense = expenses_collection.find_one({"expense_id": expense_id, "user_id": user_id})
    if not existing_expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    update_data = {k: v for k, v in expense.dict().items() if v is not None}
    if update_data:
        expenses_collection.update_one({"expense_id": expense_id, "user_id": user_id}, {"$set": update_data})

    updated_expense = expenses_collection.find_one({"expense_id": expense_id, "user_id": user_id}, {"_id": 0})
    return {"message": "Expense updated successfully", "expense": updated_expense}

@router.delete("/{expense_id}")
def delete_expense(expense_id: str, user_id: str = Depends(verify_token)):
    result = expenses_collection.delete_one({"expense_id": expense_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted successfully"}


