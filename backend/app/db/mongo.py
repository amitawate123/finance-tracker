from pymongo import MongoClient
from ..core.config import MONGO_URL

client = MongoClient(MONGO_URL)
db = client['expense_tracker']

users_collection = db['users']
expenses_collection = db['expenses']
budgets_collection = db['budgets']


