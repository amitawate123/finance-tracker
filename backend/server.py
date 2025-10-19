from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timedelta
from pymongo import MongoClient
import jwt
import bcrypt
import os
import csv
from io import StringIO
from fastapi.responses import StreamingResponse
import uuid

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017/')
client = MongoClient(MONGO_URL)
db = client['expense_tracker']
users_collection = db['users']
expenses_collection = db['expenses']
budgets_collection = db['budgets']

# JWT settings
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 43200  # 30 days

security = HTTPBearer()

# Pydantic models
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
    date: str  # ISO format date

class ExpenseUpdate(BaseModel):
    amount: Optional[float] = None
    category: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None

class BudgetSet(BaseModel):
    monthly_limit: float
    month: int
    year: int

# Helper functions
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Routes
@app.get("/")
def read_root():
    return {"message": "Expense Tracker API is running!"}

@app.post("/api/auth/signup")
def signup(user: UserSignup):
    # Check if user already exists
    existing_user = users_collection.find_one({"username": user.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Hash password
    hashed_password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt())
    
    # Create user
    user_id = str(uuid.uuid4())
    users_collection.insert_one({
        "user_id": user_id,
        "username": user.username,
        "password_hash": hashed_password,
        "created_at": datetime.utcnow().isoformat()
    })
    
    # Create token
    access_token = create_access_token({"user_id": user_id})
    
    return {
        "message": "User created successfully",
        "access_token": access_token,
        "user_id": user_id,
        "username": user.username
    }

@app.post("/api/auth/login")
def login(user: UserLogin):
    # Find user
    db_user = users_collection.find_one({"username": user.username})
    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Verify password
    if not bcrypt.checkpw(user.password.encode('utf-8'), db_user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Create token
    access_token = create_access_token({"user_id": db_user['user_id']})
    
    return {
        "message": "Login successful",
        "access_token": access_token,
        "user_id": db_user['user_id'],
        "username": db_user['username']
    }

@app.get("/api/expenses")
def get_expenses(
    user_id: str = Depends(verify_token),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category: Optional[str] = None
):
    query = {"user_id": user_id}
    
    # Add date filters
    if start_date or end_date:
        date_query = {}
        if start_date:
            date_query["$gte"] = start_date
        if end_date:
            date_query["$lte"] = end_date
        if date_query:
            query["date"] = date_query
    
    # Add category filter
    if category:
        query["category"] = category
    
    expenses = list(expenses_collection.find(query, {"_id": 0}).sort("date", -1))
    return {"expenses": expenses}

@app.post("/api/expenses")
def create_expense(expense: ExpenseCreate, user_id: str = Depends(verify_token)):
    expense_id = str(uuid.uuid4())
    expense_data = {
        "expense_id": expense_id,
        "user_id": user_id,
        "amount": expense.amount,
        "category": expense.category,
        "description": expense.description,
        "date": expense.date,
        "created_at": datetime.utcnow().isoformat()
    }
    
    expenses_collection.insert_one(expense_data)
    
    # Return clean data without MongoDB _id
    clean_expense_data = {k: v for k, v in expense_data.items() if k != "_id"}
    
    return {
        "message": "Expense created successfully",
        "expense": clean_expense_data
    }

@app.put("/api/expenses/{expense_id}")
def update_expense(
    expense_id: str,
    expense: ExpenseUpdate,
    user_id: str = Depends(verify_token)
):
    # Check if expense exists and belongs to user
    existing_expense = expenses_collection.find_one({
        "expense_id": expense_id,
        "user_id": user_id
    })
    
    if not existing_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    # Update fields
    update_data = {k: v for k, v in expense.dict().items() if v is not None}
    if update_data:
        expenses_collection.update_one(
            {"expense_id": expense_id, "user_id": user_id},
            {"$set": update_data}
        )
    
    updated_expense = expenses_collection.find_one(
        {"expense_id": expense_id, "user_id": user_id},
        {"_id": 0}
    )
    
    return {
        "message": "Expense updated successfully",
        "expense": updated_expense
    }

@app.delete("/api/expenses/{expense_id}")
def delete_expense(expense_id: str, user_id: str = Depends(verify_token)):
    result = expenses_collection.delete_one({
        "expense_id": expense_id,
        "user_id": user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    return {"message": "Expense deleted successfully"}

@app.get("/api/analytics/monthly-summary")
def get_monthly_summary(
    user_id: str = Depends(verify_token),
    month: Optional[int] = None,
    year: Optional[int] = None
):
    # Use current month/year if not provided
    now = datetime.now()
    month = month or now.month
    year = year or now.year
    
    # Get date range for the month
    start_date = f"{year}-{month:02d}-01"
    if month == 12:
        end_date = f"{year + 1}-01-01"
    else:
        end_date = f"{year}-{month + 1:02d}-01"
    
    # Get all expenses for the month
    expenses = list(expenses_collection.find({
        "user_id": user_id,
        "date": {"$gte": start_date, "$lt": end_date}
    }))
    
    total_amount = sum(exp['amount'] for exp in expenses)
    expense_count = len(expenses)
    
    # Category breakdown
    category_totals = {}
    for exp in expenses:
        cat = exp['category']
        category_totals[cat] = category_totals.get(cat, 0) + exp['amount']
    
    return {
        "month": month,
        "year": year,
        "total_amount": total_amount,
        "expense_count": expense_count,
        "category_breakdown": category_totals
    }

@app.get("/api/analytics/category-breakdown")
def get_category_breakdown(
    user_id: str = Depends(verify_token),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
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

@app.get("/api/budget/current")
def get_current_budget(
    user_id: str = Depends(verify_token),
    month: Optional[int] = None,
    year: Optional[int] = None
):
    now = datetime.now()
    month = month or now.month
    year = year or now.year
    
    budget = budgets_collection.find_one({
        "user_id": user_id,
        "month": month,
        "year": year
    }, {"_id": 0})
    
    if not budget:
        return {"budget": None, "message": "No budget set for this month"}
    
    # Calculate spent amount
    start_date = f"{year}-{month:02d}-01"
    if month == 12:
        end_date = f"{year + 1}-01-01"
    else:
        end_date = f"{year}-{month + 1:02d}-01"
    
    expenses = list(expenses_collection.find({
        "user_id": user_id,
        "date": {"$gte": start_date, "$lt": end_date}
    }))
    
    spent_amount = sum(exp['amount'] for exp in expenses)
    remaining = budget['monthly_limit'] - spent_amount
    percentage = (spent_amount / budget['monthly_limit'] * 100) if budget['monthly_limit'] > 0 else 0
    
    return {
        "budget": budget,
        "spent_amount": spent_amount,
        "remaining": remaining,
        "percentage": percentage,
        "status": "exceeded" if spent_amount > budget['monthly_limit'] else "on_track"
    }

@app.post("/api/budget/set")
def set_budget(budget: BudgetSet, user_id: str = Depends(verify_token)):
    budget_id = str(uuid.uuid4())
    
    # Check if budget already exists for this month
    existing_budget = budgets_collection.find_one({
        "user_id": user_id,
        "month": budget.month,
        "year": budget.year
    })
    
    if existing_budget:
        # Update existing budget
        budgets_collection.update_one(
            {
                "user_id": user_id,
                "month": budget.month,
                "year": budget.year
            },
            {"$set": {"monthly_limit": budget.monthly_limit}}
        )
        return {"message": "Budget updated successfully"}
    else:
        # Create new budget
        budget_data = {
            "budget_id": budget_id,
            "user_id": user_id,
            "monthly_limit": budget.monthly_limit,
            "month": budget.month,
            "year": budget.year,
            "created_at": datetime.utcnow().isoformat()
        }
        budgets_collection.insert_one(budget_data)
        # Return clean data without MongoDB _id
        clean_budget_data = {k: v for k, v in budget_data.items() if k != "_id"}
        return {"message": "Budget created successfully", "budget": clean_budget_data}

@app.get("/api/expenses/export")
def export_expenses(
    user_id: str = Depends(verify_token),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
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
    
    expenses = list(expenses_collection.find(query, {"_id": 0}).sort("date", -1))
    
    # Create CSV
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Category", "Description", "Amount"])
    
    for exp in expenses:
        writer.writerow([
            exp['date'],
            exp['category'],
            exp['description'],
            exp['amount']
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses.csv"}
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)