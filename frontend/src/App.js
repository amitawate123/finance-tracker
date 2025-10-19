import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  const [budget, setBudget] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [loading, setLoading] = useState(false);

  // Auth forms state
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ username: '', password: '' });

  // Expense form state
  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    category: 'Food',
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  // Budget form state
  const [budgetForm, setBudgetForm] = useState({
    monthly_limit: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  const categories = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Others'];
  const categoryColors = {
    'Food': 'bg-orange-100 text-orange-800',
    'Transport': 'bg-blue-100 text-blue-800',
    'Shopping': 'bg-purple-100 text-purple-800',
    'Bills': 'bg-red-100 text-red-800',
    'Entertainment': 'bg-pink-100 text-pink-800',
    'Health': 'bg-green-100 text-green-800',
    'Others': 'bg-gray-100 text-gray-800'
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      setIsAuthenticated(true);
      setCurrentUser(JSON.parse(user));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadExpenses();
      loadBudget();
      loadAnalytics();
    }
  }, [isAuthenticated]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user', JSON.stringify({ user_id: data.user_id, username: data.username }));
        setCurrentUser({ user_id: data.user_id, username: data.username });
        setIsAuthenticated(true);
        setAuthForm({ username: '', password: '' });
      } else {
        alert(data.detail || 'Authentication failed');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCurrentPage('dashboard');
  };

  const loadExpenses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/expenses`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setExpenses(data.expenses || []);
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const loadBudget = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/budget/current`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setBudget(data);
      }
    } catch (error) {
      console.error('Error loading budget:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/analytics/monthly-summary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const endpoint = editingExpense ? `/api/expenses/${editingExpense.expense_id}` : '/api/expenses';
      const method = editingExpense ? 'PUT' : 'POST';
      
      const response = await fetch(`${API_URL}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(expenseForm.amount),
          category: expenseForm.category,
          description: expenseForm.description,
          date: expenseForm.date
        })
      });

      if (response.ok) {
        setShowExpenseModal(false);
        setEditingExpense(null);
        setExpenseForm({
          amount: '',
          category: 'Food',
          description: '',
          date: new Date().toISOString().split('T')[0]
        });
        loadExpenses();
        loadBudget();
        loadAnalytics();
      } else {
        const data = await response.json();
        alert(data.detail || 'Failed to save expense');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
    setLoading(false);
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/expenses/${expenseId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        loadExpenses();
        loadBudget();
        loadAnalytics();
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleSetBudget = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/budget/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          monthly_limit: parseFloat(budgetForm.monthly_limit),
          month: parseInt(budgetForm.month),
          year: parseInt(budgetForm.year)
        })
      });

      if (response.ok) {
        setBudgetForm({
          monthly_limit: '',
          month: new Date().getMonth() + 1,
          year: new Date().getFullYear()
        });
        loadBudget();
        alert('Budget set successfully!');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
    setLoading(false);
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/expenses/export`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'expenses.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setExpenseForm({
      amount: expense.amount.toString(),
      category: expense.category,
      description: expense.description,
      date: expense.date
    });
    setShowExpenseModal(true);
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setExpenseForm({
      amount: '',
      category: 'Food',
      description: '',
      date: new Date().toISOString().split('T')[0]
    });
    setShowExpenseModal(true);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, rgba(243, 234, 255, 0.8) 0%, rgba(255, 232, 240, 0.8) 25%, rgba(232, 244, 255, 0.8) 50%, rgba(255, 232, 213, 0.8) 75%, rgba(243, 234, 255, 0.8) 100%)' }}>
        <div className="flex items-center justify-center min-h-screen px-4">
          <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">💰 Expense Tracker</h1>
              <p className="text-gray-600">Track your daily expenses with ease</p>
            </div>

            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-3 rounded-full font-semibold transition ${authMode === 'login' ? 'bg-gradient-to-r from-gray-800 to-black text-white' : 'bg-gray-100 text-gray-700'}`}
              >
                Login
              </button>
              <button
                onClick={() => setAuthMode('signup')}
                className={`flex-1 py-3 rounded-full font-semibold transition ${authMode === 'signup' ? 'bg-gradient-to-r from-gray-800 to-black text-white' : 'bg-gray-100 text-gray-700'}`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                <input
                  type="text"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-gray-800 to-black text-white py-3 rounded-full font-semibold hover:scale-105 transition disabled:opacity-50"
              >
                {loading ? 'Processing...' : (authMode === 'login' ? 'Login' : 'Sign Up')}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-8">
              <h1 className="text-2xl font-bold text-gray-900">💰 Expense Tracker</h1>
              <div className="hidden md:flex gap-2">
                <button
                  onClick={() => setCurrentPage('dashboard')}
                  className={`px-4 py-2 rounded-lg font-medium transition ${currentPage === 'dashboard' ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setCurrentPage('expenses')}
                  className={`px-4 py-2 rounded-lg font-medium transition ${currentPage === 'expenses' ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  Expenses
                </button>
                <button
                  onClick={() => setCurrentPage('analytics')}
                  className={`px-4 py-2 rounded-lg font-medium transition ${currentPage === 'analytics' ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  Analytics
                </button>
                <button
                  onClick={() => setCurrentPage('budget')}
                  className={`px-4 py-2 rounded-lg font-medium transition ${currentPage === 'budget' ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  Budget
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">Welcome, {currentUser?.username}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard */}
        {currentPage === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
              <button
                onClick={openAddModal}
                className="bg-gradient-to-r from-gray-800 to-black text-white px-6 py-3 rounded-full font-semibold hover:scale-105 transition"
              >
                + Add Expense
              </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <div className="text-sm text-gray-600 mb-2">Total Spent This Month</div>
                <div className="text-3xl font-bold text-gray-900">${analytics?.total_amount?.toFixed(2) || '0.00'}</div>
                <div className="text-sm text-gray-500 mt-1">{analytics?.expense_count || 0} transactions</div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <div className="text-sm text-gray-600 mb-2">Budget Status</div>
                {budget?.budget ? (
                  <>
                    <div className="text-3xl font-bold text-gray-900">${budget.remaining?.toFixed(2)}</div>
                    <div className="text-sm text-gray-500 mt-1">Remaining of ${budget.budget.monthly_limit}</div>
                    <div className="mt-3 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${budget.status === 'exceeded' ? 'bg-red-500' : 'bg-green-500'}`}
                        style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                      ></div>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-gray-500">No budget set</div>
                )}
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <div className="text-sm text-gray-600 mb-2">Top Category</div>
                {analytics?.category_breakdown && Object.keys(analytics.category_breakdown).length > 0 ? (
                  <>
                    <div className="text-3xl font-bold text-gray-900">
                      {Object.entries(analytics.category_breakdown).sort((a, b) => b[1] - a[1])[0][0]}
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      ${Object.entries(analytics.category_breakdown).sort((a, b) => b[1] - a[1])[0][1].toFixed(2)}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-gray-500">No expenses yet</div>
                )}
              </div>
            </div>

            {/* Recent Expenses */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Expenses</h3>
              {expenses.slice(0, 5).length > 0 ? (
                <div className="space-y-3">
                  {expenses.slice(0, 5).map((expense) => (
                    <div key={expense.expense_id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[expense.category]}`}>
                          {expense.category}
                        </span>
                        <span className="text-gray-900">{expense.description}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500">{expense.date}</span>
                        <span className="text-lg font-bold text-gray-900">${expense.amount.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-8">No expenses yet. Add your first expense!</p>
              )}
            </div>
          </div>
        )}

        {/* Expenses List */}
        {currentPage === 'expenses' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-bold text-gray-900">All Expenses</h2>
              <div className="flex gap-3">
                <button
                  onClick={handleExport}
                  className="px-6 py-3 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition font-medium"
                >
                  Export CSV
                </button>
                <button
                  onClick={openAddModal}
                  className="bg-gradient-to-r from-gray-800 to-black text-white px-6 py-3 rounded-full font-semibold hover:scale-105 transition"
                >
                  + Add Expense
                </button>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
              {expenses.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Date</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Category</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Description</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Amount</th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expenses.map((expense) => (
                        <tr key={expense.expense_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm text-gray-900">{expense.date}</td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[expense.category]}`}>
                              {expense.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{expense.description}</td>
                          <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">${expense.amount.toFixed(2)}</td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => openEditModal(expense)}
                              className="text-blue-600 hover:text-blue-800 font-medium mr-3"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteExpense(expense.expense_id)}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500 text-center py-12">No expenses yet. Add your first expense!</p>
              )}
            </div>
          </div>
        )}

        {/* Analytics */}
        {currentPage === 'analytics' && (
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-900">Analytics</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Monthly Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Expenses:</span>
                    <span className="font-bold text-gray-900">${analytics?.total_amount?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction Count:</span>
                    <span className="font-bold text-gray-900">{analytics?.expense_count || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Average per Transaction:</span>
                    <span className="font-bold text-gray-900">
                      ${analytics?.expense_count ? (analytics.total_amount / analytics.expense_count).toFixed(2) : '0.00'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Category Breakdown</h3>
                {analytics?.category_breakdown && Object.keys(analytics.category_breakdown).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(analytics.category_breakdown)
                      .sort((a, b) => b[1] - a[1])
                      .map(([category, amount]) => (
                        <div key={category} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">{category}</span>
                            <span className="font-bold text-gray-900">${amount.toFixed(2)}</span>
                          </div>
                          <div className="bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-500 h-2 rounded-full"
                              style={{ width: `${(amount / analytics.total_amount) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No data available</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Budget */}
        {currentPage === 'budget' && (
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-900">Budget Management</h2>

            {budget?.budget && (
              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Current Budget Status</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Monthly Limit:</span>
                    <span className="text-2xl font-bold text-gray-900">${budget.budget.monthly_limit.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Spent:</span>
                    <span className="text-2xl font-bold text-gray-900">${budget.spent_amount?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Remaining:</span>
                    <span className={`text-2xl font-bold ${budget.remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${budget.remaining?.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Progress</span>
                      <span className="font-medium text-gray-900">{budget.percentage?.toFixed(1)}%</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all ${budget.status === 'exceeded' ? 'bg-red-500' : budget.percentage > 80 ? 'bg-yellow-500' : 'bg-green-500'}`}
                        style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  {budget.status === 'exceeded' && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
                      <p className="text-red-800 font-medium">⚠️ You have exceeded your monthly budget!</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Set/Update Budget</h3>
              <form onSubmit={handleSetBudget} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Limit ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={budgetForm.monthly_limit}
                    onChange={(e) => setBudgetForm({ ...budgetForm, monthly_limit: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
                    <select
                      value={budgetForm.month}
                      onChange={(e) => setBudgetForm({ ...budgetForm, month: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {[...Array(12)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
                    <select
                      value={budgetForm.year}
                      onChange={(e) => setBudgetForm({ ...budgetForm, year: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {[2024, 2025, 2026].map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-gray-800 to-black text-white py-3 rounded-full font-semibold hover:scale-105 transition disabled:opacity-50"
                >
                  {loading ? 'Setting...' : 'Set Budget'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              {editingExpense ? 'Edit Expense' : 'Add New Expense'}
            </h3>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <input
                  type="text"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={expenseForm.date}
                  onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowExpenseModal(false);
                    setEditingExpense(null);
                  }}
                  className="flex-1 px-6 py-3 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-gray-800 to-black text-white py-3 rounded-full font-semibold hover:scale-105 transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : (editingExpense ? 'Update' : 'Add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;