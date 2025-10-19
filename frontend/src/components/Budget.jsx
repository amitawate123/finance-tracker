import React from 'react';

export default function Budget({ budget, budgetForm, setBudgetForm, onSubmit, loading }) {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Budget Management</h2>

      {budget?.budget && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Current Budget Status</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Monthly Limit:</span>
              <span className="text-2xl font-bold text-gray-900">₹{budget.budget.monthly_limit.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Spent:</span>
              <span className="text-2xl font-bold text-gray-900">₹{budget.spent_amount?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Remaining:</span>
              <span className={`text-2xl font-bold ${budget.remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>₹{budget.remaining?.toFixed(2)}</span>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Progress</span>
                <span className="font-medium text-gray-900">{budget.percentage?.toFixed(1)}%</span>
              </div>
              <div className="bg-gray-200 rounded-full h-3">
                <div className={`h-3 rounded-full transition-all ${budget.status === 'exceeded' ? 'bg-red-500' : budget.percentage > 80 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${Math.min(budget.percentage, 100)}%` }}></div>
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
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Limit (₹)</label>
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
                  <option key={i + 1} value={i + 1}>{new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}</option>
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
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-gray-800 to-black text-white py-3 rounded-full font-semibold hover:scale-105 transition disabled:opacity-50">
            {loading ? 'Setting...' : 'Set Budget'}
          </button>
        </form>
      </div>
    </div>
  );
}


