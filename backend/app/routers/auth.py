from fastapi import APIRouter, HTTPException
import bcrypt
import uuid
from datetime import datetime

from ..db.mongo import users_collection
from ..core.security import create_access_token
from ..schemas.models import UserSignup, UserLogin

router = APIRouter(prefix="/api/auth")

@router.post("/signup")
def signup(user: UserSignup):
    existing_user = users_collection.find_one({"username": user.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")

    hashed_password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt())

    user_id = str(uuid.uuid4())
    users_collection.insert_one({
        "user_id": user_id,
        "username": user.username,
        "password_hash": hashed_password,
        "created_at": datetime.utcnow().isoformat()
    })

    access_token = create_access_token({"user_id": user_id})

    return {
        "message": "User created successfully",
        "access_token": access_token,
        "user_id": user_id,
        "username": user.username
    }

@router.post("/login")
def login(user: UserLogin):
    db_user = users_collection.find_one({"username": user.username})
    if not db_user:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    if not bcrypt.checkpw(user.password.encode('utf-8'), db_user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    access_token = create_access_token({"user_id": db_user['user_id']})

    return {
        "message": "Login successful",
        "access_token": access_token,
        "user_id": db_user['user_id'],
        "username": db_user['username']
    }


