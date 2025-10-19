const API_URL = process.env.REACT_APP_BACKEND_URL || '';

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function authRequest(mode, body) {
  const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response;
}

export async function fetchExpenses() {
  const response = await fetch(`${API_URL}/api/expenses`, {
    headers: { ...getAuthHeaders() },
  });
  return response;
}

export async function createOrUpdateExpense(expense, editingExpenseId) {
  const endpoint = editingExpenseId ? `/api/expenses/${editingExpenseId}` : '/api/expenses';
  const method = editingExpenseId ? 'PUT' : 'POST';
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(expense),
  });
  return response;
}

export async function deleteExpense(expenseId) {
  const response = await fetch(`${API_URL}/api/expenses/${expenseId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() },
  });
  return response;
}

export async function exportExpenses() {
  const response = await fetch(`${API_URL}/api/expenses/export`, {
    headers: { ...getAuthHeaders() },
  });
  return response;
}

export async function fetchCurrentBudget() {
  const response = await fetch(`${API_URL}/api/budget/current`, {
    headers: { ...getAuthHeaders() },
  });
  return response;
}

export async function setBudget(payload) {
  const response = await fetch(`${API_URL}/api/budget/set`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  return response;
}

export async function fetchMonthlyAnalytics() {
  const response = await fetch(`${API_URL}/api/analytics/monthly-summary`, {
    headers: { ...getAuthHeaders() },
  });
  return response;
}


