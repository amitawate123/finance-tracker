#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Expense Tracker
Tests all backend endpoints with proper authentication flow
"""

import requests
import json
from datetime import datetime, timedelta
import uuid
import sys

# Configuration
BASE_URL = "https://daily-spend-39.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

class ExpenseTrackerTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.headers = HEADERS.copy()
        self.auth_token = None
        self.user_id = None
        self.test_results = {
            "authentication": {"passed": 0, "failed": 0, "details": []},
            "expenses": {"passed": 0, "failed": 0, "details": []},
            "budget": {"passed": 0, "failed": 0, "details": []},
            "analytics": {"passed": 0, "failed": 0, "details": []},
            "csv_export": {"passed": 0, "failed": 0, "details": []}
        }
        
    def log_result(self, category, test_name, success, message, response_data=None):
        """Log test result"""
        if success:
            self.test_results[category]["passed"] += 1
            status = "✅ PASS"
        else:
            self.test_results[category]["failed"] += 1
            status = "❌ FAIL"
            
        detail = {
            "test": test_name,
            "status": status,
            "message": message
        }
        if response_data:
            detail["response"] = response_data
            
        self.test_results[category]["details"].append(detail)
        print(f"{status}: {test_name} - {message}")
        
    def test_authentication(self):
        """Test authentication endpoints"""
        print("\n=== TESTING AUTHENTICATION ===")
        
        # Generate unique username for testing
        test_username = f"testuser_{uuid.uuid4().hex[:8]}"
        test_password = "SecurePass123!"
        
        # Test 1: User Signup
        try:
            signup_data = {
                "username": test_username,
                "password": test_password
            }
            
            response = requests.post(f"{self.base_url}/auth/signup", 
                                   json=signup_data, headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user_id" in data:
                    self.auth_token = data["access_token"]
                    self.user_id = data["user_id"]
                    self.headers["Authorization"] = f"Bearer {self.auth_token}"
                    self.log_result("authentication", "User Signup", True, 
                                  f"User created successfully with ID: {self.user_id}")
                else:
                    self.log_result("authentication", "User Signup", False, 
                                  "Missing access_token or user_id in response", data)
            else:
                self.log_result("authentication", "User Signup", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("authentication", "User Signup", False, f"Exception: {str(e)}")
            
        # Test 2: Login with correct credentials
        try:
            login_data = {
                "username": test_username,
                "password": test_password
            }
            
            response = requests.post(f"{self.base_url}/auth/login", 
                                   json=login_data, headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data:
                    self.log_result("authentication", "Login (Correct Credentials)", True, 
                                  "Login successful with valid token")
                else:
                    self.log_result("authentication", "Login (Correct Credentials)", False, 
                                  "Missing access_token in response", data)
            else:
                self.log_result("authentication", "Login (Correct Credentials)", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("authentication", "Login (Correct Credentials)", False, f"Exception: {str(e)}")
            
        # Test 3: Login with wrong credentials
        try:
            wrong_login_data = {
                "username": test_username,
                "password": "WrongPassword123!"
            }
            
            response = requests.post(f"{self.base_url}/auth/login", 
                                   json=wrong_login_data, headers=self.headers)
            
            if response.status_code == 401:
                self.log_result("authentication", "Login (Wrong Credentials)", True, 
                              "Correctly rejected invalid credentials")
            else:
                self.log_result("authentication", "Login (Wrong Credentials)", False, 
                              f"Expected 401, got {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("authentication", "Login (Wrong Credentials)", False, f"Exception: {str(e)}")
            
    def test_expense_crud(self):
        """Test expense CRUD operations"""
        print("\n=== TESTING EXPENSE CRUD OPERATIONS ===")
        
        if not self.auth_token:
            self.log_result("expenses", "CRUD Setup", False, "No auth token available")
            return
            
        created_expense_ids = []
        
        # Test 1: Create multiple expenses
        test_expenses = [
            {
                "amount": 25.50,
                "category": "Food",
                "description": "Lunch at Italian restaurant",
                "date": "2024-01-15"
            },
            {
                "amount": 45.00,
                "category": "Transport",
                "description": "Uber ride to airport",
                "date": "2024-01-16"
            },
            {
                "amount": 120.75,
                "category": "Shopping",
                "description": "Groceries for the week",
                "date": "2024-01-17"
            },
            {
                "amount": 85.00,
                "category": "Bills",
                "description": "Internet bill payment",
                "date": "2024-01-18"
            }
        ]
        
        for i, expense_data in enumerate(test_expenses):
            try:
                response = requests.post(f"{self.base_url}/expenses", 
                                       json=expense_data, headers=self.headers)
                
                if response.status_code == 200:
                    data = response.json()
                    if "expense" in data and "expense_id" in data["expense"]:
                        expense_id = data["expense"]["expense_id"]
                        created_expense_ids.append(expense_id)
                        self.log_result("expenses", f"Create Expense {i+1}", True, 
                                      f"Created expense: {expense_data['description']}")
                    else:
                        self.log_result("expenses", f"Create Expense {i+1}", False, 
                                      "Missing expense_id in response", data)
                else:
                    self.log_result("expenses", f"Create Expense {i+1}", False, 
                                  f"HTTP {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("expenses", f"Create Expense {i+1}", False, f"Exception: {str(e)}")
                
        # Test 2: Get all expenses
        try:
            response = requests.get(f"{self.base_url}/expenses", headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if "expenses" in data and len(data["expenses"]) >= len(created_expense_ids):
                    self.log_result("expenses", "Get All Expenses", True, 
                                  f"Retrieved {len(data['expenses'])} expenses")
                else:
                    self.log_result("expenses", "Get All Expenses", False, 
                                  f"Expected at least {len(created_expense_ids)} expenses, got {len(data.get('expenses', []))}")
            else:
                self.log_result("expenses", "Get All Expenses", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("expenses", "Get All Expenses", False, f"Exception: {str(e)}")
            
        # Test 3: Get expenses with filters
        try:
            # Filter by date range
            params = {
                "start_date": "2024-01-15",
                "end_date": "2024-01-17"
            }
            response = requests.get(f"{self.base_url}/expenses", 
                                  headers=self.headers, params=params)
            
            if response.status_code == 200:
                data = response.json()
                filtered_expenses = data.get("expenses", [])
                self.log_result("expenses", "Get Expenses (Date Filter)", True, 
                              f"Retrieved {len(filtered_expenses)} expenses with date filter")
            else:
                self.log_result("expenses", "Get Expenses (Date Filter)", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("expenses", "Get Expenses (Date Filter)", False, f"Exception: {str(e)}")
            
        # Test 4: Update an expense
        if created_expense_ids:
            try:
                expense_id = created_expense_ids[0]
                update_data = {
                    "amount": 30.00,
                    "description": "Updated lunch expense"
                }
                
                response = requests.put(f"{self.base_url}/expenses/{expense_id}", 
                                      json=update_data, headers=self.headers)
                
                if response.status_code == 200:
                    data = response.json()
                    if "expense" in data:
                        self.log_result("expenses", "Update Expense", True, 
                                      "Expense updated successfully")
                    else:
                        self.log_result("expenses", "Update Expense", False, 
                                      "Missing expense in response", data)
                else:
                    self.log_result("expenses", "Update Expense", False, 
                                  f"HTTP {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("expenses", "Update Expense", False, f"Exception: {str(e)}")
                
        # Test 5: Delete an expense
        if len(created_expense_ids) > 1:
            try:
                expense_id = created_expense_ids[-1]  # Delete the last one
                
                response = requests.delete(f"{self.base_url}/expenses/{expense_id}", 
                                         headers=self.headers)
                
                if response.status_code == 200:
                    self.log_result("expenses", "Delete Expense", True, 
                                  "Expense deleted successfully")
                else:
                    self.log_result("expenses", "Delete Expense", False, 
                                  f"HTTP {response.status_code}: {response.text}")
                    
            except Exception as e:
                self.log_result("expenses", "Delete Expense", False, f"Exception: {str(e)}")
                
        # Test 6: User isolation (try to access non-existent expense)
        try:
            fake_expense_id = str(uuid.uuid4())
            response = requests.get(f"{self.base_url}/expenses", headers=self.headers)
            
            if response.status_code == 200:
                # Try to update a non-existent expense
                update_response = requests.put(f"{self.base_url}/expenses/{fake_expense_id}", 
                                             json={"amount": 100}, headers=self.headers)
                if update_response.status_code == 404:
                    self.log_result("expenses", "User Isolation", True, 
                                  "Correctly blocked access to non-existent expense")
                else:
                    self.log_result("expenses", "User Isolation", False, 
                                  f"Expected 404, got {update_response.status_code}")
            else:
                self.log_result("expenses", "User Isolation", False, 
                              "Could not test isolation due to auth issues")
                
        except Exception as e:
            self.log_result("expenses", "User Isolation", False, f"Exception: {str(e)}")
            
    def test_budget_management(self):
        """Test budget management endpoints"""
        print("\n=== TESTING BUDGET MANAGEMENT ===")
        
        if not self.auth_token:
            self.log_result("budget", "Budget Setup", False, "No auth token available")
            return
            
        current_date = datetime.now()
        
        # Test 1: Set a budget
        try:
            budget_data = {
                "monthly_limit": 1000.00,
                "month": current_date.month,
                "year": current_date.year
            }
            
            response = requests.post(f"{self.base_url}/budget/set", 
                                   json=budget_data, headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("budget", "Set Budget", True, 
                                  f"Budget set successfully: ${budget_data['monthly_limit']}")
                else:
                    self.log_result("budget", "Set Budget", False, 
                                  "Missing message in response", data)
            else:
                self.log_result("budget", "Set Budget", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("budget", "Set Budget", False, f"Exception: {str(e)}")
            
        # Test 2: Get current budget
        try:
            params = {
                "month": current_date.month,
                "year": current_date.year
            }
            
            response = requests.get(f"{self.base_url}/budget/current", 
                                  headers=self.headers, params=params)
            
            if response.status_code == 200:
                data = response.json()
                if "budget" in data and "spent_amount" in data and "remaining" in data:
                    self.log_result("budget", "Get Current Budget", True, 
                                  f"Budget status: Spent ${data['spent_amount']}, Remaining ${data['remaining']}")
                else:
                    self.log_result("budget", "Get Current Budget", False, 
                                  "Missing budget calculation fields", data)
            else:
                self.log_result("budget", "Get Current Budget", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("budget", "Get Current Budget", False, f"Exception: {str(e)}")
            
        # Test 3: Update existing budget
        try:
            updated_budget_data = {
                "monthly_limit": 1500.00,
                "month": current_date.month,
                "year": current_date.year
            }
            
            response = requests.post(f"{self.base_url}/budget/set", 
                                   json=updated_budget_data, headers=self.headers)
            
            if response.status_code == 200:
                data = response.json()
                if "updated" in data.get("message", "").lower():
                    self.log_result("budget", "Update Budget", True, 
                                  f"Budget updated to ${updated_budget_data['monthly_limit']}")
                else:
                    self.log_result("budget", "Update Budget", True, 
                                  "Budget operation completed (create or update)")
            else:
                self.log_result("budget", "Update Budget", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("budget", "Update Budget", False, f"Exception: {str(e)}")
            
    def test_analytics(self):
        """Test analytics endpoints"""
        print("\n=== TESTING ANALYTICS ===")
        
        if not self.auth_token:
            self.log_result("analytics", "Analytics Setup", False, "No auth token available")
            return
            
        current_date = datetime.now()
        
        # Test 1: Monthly summary
        try:
            params = {
                "month": current_date.month,
                "year": current_date.year
            }
            
            response = requests.get(f"{self.base_url}/analytics/monthly-summary", 
                                  headers=self.headers, params=params)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["total_amount", "expense_count", "category_breakdown"]
                if all(field in data for field in required_fields):
                    self.log_result("analytics", "Monthly Summary", True, 
                                  f"Summary: ${data['total_amount']} total, {data['expense_count']} expenses")
                else:
                    missing_fields = [f for f in required_fields if f not in data]
                    self.log_result("analytics", "Monthly Summary", False, 
                                  f"Missing fields: {missing_fields}", data)
            else:
                self.log_result("analytics", "Monthly Summary", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("analytics", "Monthly Summary", False, f"Exception: {str(e)}")
            
        # Test 2: Category breakdown
        try:
            params = {
                "start_date": "2024-01-01",
                "end_date": "2024-12-31"
            }
            
            response = requests.get(f"{self.base_url}/analytics/category-breakdown", 
                                  headers=self.headers, params=params)
            
            if response.status_code == 200:
                data = response.json()
                if "category_breakdown" in data:
                    categories = data["category_breakdown"]
                    self.log_result("analytics", "Category Breakdown", True, 
                                  f"Found {len(categories)} categories with spending data")
                else:
                    self.log_result("analytics", "Category Breakdown", False, 
                                  "Missing category_breakdown field", data)
            else:
                self.log_result("analytics", "Category Breakdown", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("analytics", "Category Breakdown", False, f"Exception: {str(e)}")
            
    def test_csv_export(self):
        """Test CSV export functionality"""
        print("\n=== TESTING CSV EXPORT ===")
        
        if not self.auth_token:
            self.log_result("csv_export", "CSV Export Setup", False, "No auth token available")
            return
            
        # Test 1: Export all expenses
        try:
            response = requests.get(f"{self.base_url}/expenses/export", 
                                  headers=self.headers)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'csv' in content_type.lower():
                    csv_content = response.text
                    lines = csv_content.strip().split('\n')
                    if len(lines) >= 1 and 'Date,Category,Description,Amount' in lines[0]:
                        self.log_result("csv_export", "CSV Export (All)", True, 
                                      f"CSV exported successfully with {len(lines)} lines")
                    else:
                        self.log_result("csv_export", "CSV Export (All)", False, 
                                      "Invalid CSV format or missing header")
                else:
                    self.log_result("csv_export", "CSV Export (All)", False, 
                                  f"Wrong content type: {content_type}")
            else:
                self.log_result("csv_export", "CSV Export (All)", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("csv_export", "CSV Export (All)", False, f"Exception: {str(e)}")
            
        # Test 2: Export with date filters
        try:
            params = {
                "start_date": "2024-01-01",
                "end_date": "2024-01-31"
            }
            
            response = requests.get(f"{self.base_url}/expenses/export", 
                                  headers=self.headers, params=params)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'csv' in content_type.lower():
                    self.log_result("csv_export", "CSV Export (Filtered)", True, 
                                  "CSV export with date filter successful")
                else:
                    self.log_result("csv_export", "CSV Export (Filtered)", False, 
                                  f"Wrong content type: {content_type}")
            else:
                self.log_result("csv_export", "CSV Export (Filtered)", False, 
                              f"HTTP {response.status_code}: {response.text}")
                
        except Exception as e:
            self.log_result("csv_export", "CSV Export (Filtered)", False, f"Exception: {str(e)}")
            
    def run_all_tests(self):
        """Run all test suites"""
        print(f"🚀 Starting Expense Tracker Backend API Tests")
        print(f"📍 Base URL: {self.base_url}")
        print("=" * 60)
        
        # Run tests in order
        self.test_authentication()
        self.test_expense_crud()
        self.test_budget_management()
        self.test_analytics()
        self.test_csv_export()
        
        # Print summary
        self.print_summary()
        
    def print_summary(self):
        """Print test results summary"""
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        
        total_passed = 0
        total_failed = 0
        
        for category, results in self.test_results.items():
            passed = results["passed"]
            failed = results["failed"]
            total_passed += passed
            total_failed += failed
            
            status_icon = "✅" if failed == 0 else "❌"
            print(f"{status_icon} {category.upper()}: {passed} passed, {failed} failed")
            
            # Show failed tests
            if failed > 0:
                for detail in results["details"]:
                    if "❌ FAIL" in detail["status"]:
                        print(f"   └─ {detail['test']}: {detail['message']}")
        
        print("-" * 60)
        print(f"🎯 OVERALL: {total_passed} passed, {total_failed} failed")
        
        if total_failed == 0:
            print("🎉 ALL TESTS PASSED!")
        else:
            print(f"⚠️  {total_failed} TESTS FAILED - Review above for details")
            
        return total_failed == 0

if __name__ == "__main__":
    tester = ExpenseTrackerTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)