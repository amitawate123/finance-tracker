import React, { useEffect, useState } from 'react';
import './App.css';
import AuthForm from './components/AuthForm';
import NavBar from './components/NavBar';
import Dashboard from './components/Dashboard';
import ExpensesTable from './components/ExpensesTable';
import Analytics from './components/Analytics';
import Budget from './components/Budget';
import ExpenseModal from './components/ExpenseModal';
import { createOrUpdateExpense, fetchCurrentBudget, fetchExpenses, fetchMonthlyAnalytics, authRequest, exportExpenses, deleteExpense as apiDeleteExpense, setBudget as apiSetBudget } from './services/api';

export default function AppRefactored() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  const [budget, setBudget] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [loading, setLoading] = useState(false);

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ username: '', password: '' });

  const [expenseForm, setExpenseForm] = useState({
    amount: '',
    category: 'Food',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [budgetForm, setBudgetForm] = useState({
    monthly_limit: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });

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
      const response = await authRequest(authMode, authForm);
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
      const response = await fetchExpenses();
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
      const response = await fetchCurrentBudget();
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
      const response = await fetchMonthlyAnalytics();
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
      const response = await createOrUpdateExpense({
        amount: parseFloat(expenseForm.amount),
        category: expenseForm.category,
        description: expenseForm.description,
        date: expenseForm.date,
      }, editingExpense ? editingExpense.expense_id : undefined);

      if (response.ok) {
        setShowExpenseModal(false);
        setEditingExpense(null);
        setExpenseForm({
          amount: '',
          category: 'Food',
          description: '',
          date: new Date().toISOString().split('T')[0],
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
      const response = await apiDeleteExpense(expenseId);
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
      const response = await apiSetBudget({
        monthly_limit: parseFloat(budgetForm.monthly_limit),
        month: parseInt(budgetForm.month),
        year: parseInt(budgetForm.year),
      });

      if (response.ok) {
        setBudgetForm({
          monthly_limit: '',
          month: new Date().getMonth() + 1,
          year: new Date().getFullYear(),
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
      const response = await exportExpenses();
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
      date: expense.date,
    });
    setShowExpenseModal(true);
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setExpenseForm({
      amount: '',
      category: 'Food',
      description: '',
      date: new Date().toISOString().split('T')[0],
    });
    setShowExpenseModal(true);
  };

  if (!isAuthenticated) {
    return (
      <AuthForm
        authMode={authMode}
        authForm={authForm}
        setAuthMode={setAuthMode}
        setAuthForm={setAuthForm}
        onSubmit={handleAuth}
        loading={loading}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <NavBar currentUser={currentUser} currentPage={currentPage} setCurrentPage={setCurrentPage} onLogout={handleLogout} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentPage === 'dashboard' && (
          <Dashboard analytics={analytics} budget={budget} expenses={expenses} onAddExpense={openAddModal} />
        )}

        {currentPage === 'expenses' && (
          <ExpensesTable
            expenses={expenses}
            onExport={handleExport}
            onAddExpense={openAddModal}
            onEditExpense={openEditModal}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {currentPage === 'analytics' && <Analytics analytics={analytics} />}

        {currentPage === 'budget' && (
          <Budget
            budget={budget}
            budgetForm={budgetForm}
            setBudgetForm={setBudgetForm}
            onSubmit={handleSetBudget}
            loading={loading}
          />
        )}
      </div>

      <ExpenseModal
        show={showExpenseModal}
        editingExpense={editingExpense}
        expenseForm={expenseForm}
        setExpenseForm={setExpenseForm}
        onClose={() => { setShowExpenseModal(false); setEditingExpense(null); }}
        onSubmit={handleAddExpense}
        loading={loading}
      />
    </div>
  );
}


