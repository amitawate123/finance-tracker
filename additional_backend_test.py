#!/usr/bin/env python3
"""
Additional Backend API Tests for Edge Cases and Validation
"""

import requests
import json
from datetime import datetime
import uuid

BASE_URL = "https://daily-spend-39.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def test_edge_cases():
    """Test edge cases and validation"""
    print("🔍 Testing Edge Cases and Validation")
    print("=" * 50)
    
    # Create a test user
    test_username = f"edgetest_{uuid.uuid4().hex[:8]}"
    signup_data = {"username": test_username, "password": "TestPass123!"}
    
    response = requests.post(f"{BASE_URL}/auth/signup", json=signup_data, headers=HEADERS)
    if response.status_code != 200:
        print("❌ Failed to create test user")
        return
        
    token = response.json()["access_token"]
    auth_headers = HEADERS.copy()
    auth_headers["Authorization"] = f"Bearer {token}"
    
    print("✅ Test user created successfully")
    
    # Test 1: Invalid expense data
    print("\n📝 Testing expense validation...")
    
    invalid_expenses = [
        {"amount": -50, "category": "Food", "description": "Negative amount", "date": "2024-01-15"},
        {"amount": "invalid", "category": "Food", "description": "Invalid amount", "date": "2024-01-15"},
        {"amount": 50, "category": "InvalidCategory", "description": "Invalid category", "date": "2024-01-15"},
        {"amount": 50, "category": "Food", "description": "Invalid date", "date": "invalid-date"}
    ]
    
    for i, invalid_expense in enumerate(invalid_expenses):
        try:
            response = requests.post(f"{BASE_URL}/expenses", json=invalid_expense, headers=auth_headers)
            if response.status_code in [400, 422]:  # Validation error expected
                print(f"✅ Validation test {i+1}: Correctly rejected invalid data")
            else:
                print(f"⚠️  Validation test {i+1}: Expected validation error, got {response.status_code}")
        except Exception as e:
            print(f"❌ Validation test {i+1}: Exception - {str(e)}")
    
    # Test 2: Unauthorized access
    print("\n🔒 Testing unauthorized access...")
    
    no_auth_headers = HEADERS.copy()
    
    endpoints_to_test = [
        ("GET", "/expenses"),
        ("POST", "/expenses"),
        ("GET", "/budget/current"),
        ("POST", "/budget/set"),
        ("GET", "/analytics/monthly-summary"),
        ("GET", "/expenses/export")
    ]
    
    for method, endpoint in endpoints_to_test:
        try:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}", headers=no_auth_headers)
            else:
                response = requests.post(f"{BASE_URL}{endpoint}", json={}, headers=no_auth_headers)
                
            if response.status_code == 401:
                print(f"✅ {method} {endpoint}: Correctly blocked unauthorized access")
            else:
                print(f"⚠️  {method} {endpoint}: Expected 401, got {response.status_code}")
        except Exception as e:
            print(f"❌ {method} {endpoint}: Exception - {str(e)}")
    
    # Test 3: Budget calculations with actual expenses
    print("\n💰 Testing budget calculations with real data...")
    
    # Create some expenses
    test_expenses = [
        {"amount": 100.00, "category": "Food", "description": "Groceries", "date": "2025-10-15"},
        {"amount": 50.00, "category": "Transport", "description": "Gas", "date": "2025-10-16"},
        {"amount": 200.00, "category": "Shopping", "description": "Clothes", "date": "2025-10-17"}
    ]
    
    total_spent = sum(exp["amount"] for exp in test_expenses)
    
    for expense in test_expenses:
        response = requests.post(f"{BASE_URL}/expenses", json=expense, headers=auth_headers)
        if response.status_code != 200:
            print(f"❌ Failed to create expense: {expense['description']}")
            return
    
    print(f"✅ Created {len(test_expenses)} test expenses (Total: ${total_spent})")
    
    # Set a budget
    budget_data = {"monthly_limit": 300.00, "month": 10, "year": 2025}
    response = requests.post(f"{BASE_URL}/budget/set", json=budget_data, headers=auth_headers)
    
    if response.status_code == 200:
        print("✅ Budget set successfully")
    else:
        print(f"❌ Failed to set budget: {response.status_code}")
        return
    
    # Check budget calculations
    response = requests.get(f"{BASE_URL}/budget/current?month=10&year=2025", headers=auth_headers)
    
    if response.status_code == 200:
        budget_info = response.json()
        spent = budget_info.get("spent_amount", 0)
        remaining = budget_info.get("remaining", 0)
        percentage = budget_info.get("percentage", 0)
        
        print(f"✅ Budget calculations: Spent ${spent}, Remaining ${remaining}, {percentage:.1f}%")
        
        # Verify calculations
        expected_remaining = 300.00 - spent
        expected_percentage = (spent / 300.00) * 100
        
        if abs(remaining - expected_remaining) < 0.01 and abs(percentage - expected_percentage) < 0.1:
            print("✅ Budget calculations are accurate")
        else:
            print(f"⚠️  Budget calculation mismatch: Expected remaining ${expected_remaining}, got ${remaining}")
    else:
        print(f"❌ Failed to get budget info: {response.status_code}")
    
    # Test 4: Analytics accuracy
    print("\n📊 Testing analytics accuracy...")
    
    response = requests.get(f"{BASE_URL}/analytics/monthly-summary?month=10&year=2025", headers=auth_headers)
    
    if response.status_code == 200:
        analytics = response.json()
        total_amount = analytics.get("total_amount", 0)
        expense_count = analytics.get("expense_count", 0)
        
        print(f"✅ Analytics: ${total_amount} total, {expense_count} expenses")
        
        if expense_count == len(test_expenses) and abs(total_amount - total_spent) < 0.01:
            print("✅ Analytics calculations are accurate")
        else:
            print(f"⚠️  Analytics mismatch: Expected {len(test_expenses)} expenses totaling ${total_spent}")
    else:
        print(f"❌ Failed to get analytics: {response.status_code}")
    
    print("\n🎯 Edge case testing completed!")

if __name__ == "__main__":
    test_edge_cases()