from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import ALLOWED_ORIGINS
from .routers.root import router as root_router
from .routers.auth import router as auth_router
from .routers.expenses import router as expenses_router
from .routers.analytics import router as analytics_router
from .routers.budget import router as budget_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if ALLOWED_ORIGINS != ['*'] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(root_router)
app.include_router(auth_router)
app.include_router(expenses_router)
app.include_router(analytics_router)
app.include_router(budget_router)


